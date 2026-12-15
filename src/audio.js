import {watch,prefs} from './preferences.js'
const groups=['boots','shale','wet','splash','steel','strike','chips','crumble','motor']
export async function createSoundscape(outdoor=false){
 const offline=new URLSearchParams(location.search).has('capture')
 let playhead=0
 const ac=offline?new OfflineAudioContext(2,48000*12.5,48000):new AudioContext(), master=ac.createGain(), comp=ac.createDynamicsCompressor()
 master.gain.value=.84;master.connect(comp);comp.connect(ac.destination)
 const media=offline?null:ac.createMediaStreamDestination();if(media)comp.connect(media)
 const room=ac.createConvolver(),wet=ac.createGain(),send=ac.createGain()
 room.connect(wet);wet.connect(master);send.connect(room)
 wet.gain.value=.29
 const buses={}
 for(const name of ['music','effectsVol','ambient','ui']){
  const bus=buses[name]=ac.createGain()
  bus.connect(master)
  if(name==='effectsVol'||name==='ui')bus.connect(send)
 }
 const volume=()=>{
  const time=offline?playhead:ac.currentTime
  master.gain.setTargetAtTime(.84*prefs.master/100*(prefs.quiet&&document.hidden&&!offline?.18:1),time,.045)
  for(const [name,bus] of Object.entries(buses))bus.gain.setTargetAtTime(prefs[name]/100,time,.035)
 }
 watch(volume)
 if(!offline)document.addEventListener('visibilitychange',volume)
 const bank={},prev={}
 let live=false,ready=false,next=3
 const files=['coins0','coins1','pain0','pain1','pain2','hearth','gate','arrival','cave','flow','air','response','drip','break','fall','glass',...groups.flatMap(g=>Array.from({length:5},(_,i)=>g+i))]
 const loaded=Promise.all(files.map(async n=>{
  const data=await fetch('/generated/audio/'+n+'.mp3')
  bank[n]=await ac.decodeAudioData(await data.arrayBuffer())
 })).then(()=>{
  room.buffer=bank.response;ready=true
 })
 function play(name,gain,world,rate=1,delay=0,loop=false,offset=0,length){
  if(!ready||!live)return
  if(groups.includes(name)){
   const i=((prev[name]??0)+1+Math.floor(Math.random()*4))%5
   prev[name]=i;name+=i
  }
  const src=ac.createBufferSource(),vol=ac.createGain()
  src.buffer=bank[name];vol.gain.value=gain;src.loop=loop
  src.playbackRate.value=rate*(loop?1:.96+Math.random()*.08)
  src.connect(vol)
  let output=vol
  if(world){
    const p=ac.createPanner()
    p.distanceModel='inverse';p.refDistance=3;p.rolloffFactor=.82
    p.positionX.value=world.x;p.positionY.value=world.y;p.positionZ.value=world.z
    vol.connect(p);output=p
  }
  const group=loop||name==='drip'?'ambient':(name==='glass'||name.startsWith('coins'))&&!world?'ui':'effectsVol'
  output.connect(buses[group])
  src.start((offline?playhead:ac.currentTime)+delay,offset,length)
  return vol.gain
 }
 let fire,air,drain,flow,falls,currentLevel=outdoor?0:-1
 const cues=new Map()
 let musicOn=true
 try{musicOn=localStorage.getItem('deepvein.music')!=='off'}catch{}
 const now=()=>offline?playhead:ac.currentTime
 function music(){
  if(!live)return
  const name=musicOn&&currentLevel>=0?['daylight','undertow','facets','frostline','afterglow'][currentLevel]:null
  for(const [key,cue] of cues)if(key!==name&&cue.source){
   cue.vol.gain.setTargetAtTime(0,now(),.52)
   cue.source.stop(now()+3);cue.source=null
  }
  if(!name)return
  if(!cues.has(name)){
   const cue={}
   cues.set(name,cue)
   cue.ready=fetch('/generated/audio/'+name+'.mp3').then(r=>r.arrayBuffer()).then(bytes=>ac.decodeAudioData(bytes)).then(buf=>{
    cue.buf=buf
    return music()
   }).catch(()=>{cues.delete(name);console.warn('Music unavailable')})
  }
  const cue=cues.get(name)
  if(!cue.buf)return cue.ready
  if(cue.source)return
  const source=cue.source=ac.createBufferSource(),vol=cue.vol=ac.createGain()
  source.buffer=cue.buf;source.loop=true
  vol.gain.value=0
  source.connect(vol);vol.connect(buses.music)
  source.start(now());vol.gain.setTargetAtTime(outdoor?.145:.12,now(),.72)
 }
 function toggleMusic(){
  musicOn=!musicOn
  try{localStorage.setItem('deepvein.music',musicOn?'on':'off')}catch{}
  music()
  return musicOn
 }
 function changeLevel(surface,level){
  outdoor=surface;currentLevel=level
  music()
  if(!live)return
  const now=offline?playhead:ac.currentTime
  for(const [g,v] of [[air,surface?.092:.048],[drain,surface?0:.116],[fire,level===4?.31:0],[flow,surface||level>=3?0:level===1?.235:.147],[falls,level===1?.33:0]]){
   g.setTargetAtTime(v,now,.24)
  }
 }
 function lift(){
  if(!live)return
  play('gate',.49,null,.98,.01,false,.28,4.47);play('crumble',.112,null,.79,.04)
  play('air',.21,null,.88,.05,false,0,4.35)
  for(let i=0;i<7;i++)play('steel',.067,null,.86+i*.022,.88+i*.43)
  play('arrival',.22,null,.94,3.72,false,2.17,2.2)
  play('strike',.2,null,.82,4.31)
 }
 async function enable(){
  if(!offline)await ac.resume();await loaded
  if(live)return
  live=true
  fire=play('hearth',0,null,.78,0,true)
  air=play('air',outdoor?.092:.048,null,.95,0,true)
  drain=play('cave',outdoor?0:.116,null,1,0,true)
  flow=play('flow',outdoor?0:.147,{x:5,y:.2,z:-2},1,0,true)
  falls=play('flow',0,{x:-10.26,y:1,z:-5.7},.91,0,true,2)
  changeLevel(outdoor,currentLevel)
  if(offline)await music()
 }
 return {enable,lift,toggleMusic,get musicOn(){return musicOn},changeLevel,loaded,media,setTime:t=>playhead=t,render:()=>ac.startRendering(),
 magic(kind,pos,zone=currentLevel){
  if(kind==='shot'){
   // Cut the long tails of the recorded transients before the next shot.
   const at=now()
   play('strike',.59,pos,.82,0,false,0,.14)?.setTargetAtTime(0,at+.037,.015)
   play('steel',.31,pos,1.12,.006,false,0,.115)?.setTargetAtTime(0,at+.03,.013)
  }
  if(kind==='hit')play('chips',.115,null,1.14,.022,false,0,.16)?.setTargetAtTime(0,now()+.078,.024)
  if(kind==='warn'){
   play('steel',.26,null,.76)
   play(['shale','splash','glass','break','crumble'][zone],.34,null,[.74,.83,1.16,.87,.68][zone],.045,false,0,.71)
   play('air',.21,null,1.42,.24,false,1.8,.77)
  }
  if(kind==='blast'){
   const at=now()
   // Simultaneous fissures share the low impact. Staggered hits keep their direction.
   if(at-(prev.blast??-1)<.095)return
   prev.blast=at
   play('strike',.47,null,.65)
   play(['crumble','splash','glass','break','fall'][zone],.87,pos,[.78,.82,.93,.76,.8][zone],.014,false,0,1.42)
   play(['shale','wet','break','chips','crumble'][zone],.42,null,.86,.07,false,0,.74)
  }
  if(kind==='hurt'){
   prev.voice=prev.voice===undefined?Math.floor(Math.random()*3):(prev.voice+1+Math.floor(Math.random()*2))%3
   play('steel',.46,null,.71)
   play('strike',.52,null,.67,.012)
   play('pain'+prev.voice,.76,null,.96,.032)
   play('shale',.23,null,.96,.094)
  }
  if(kind==='start'||kind==='end'){play('gate',.31,null,.89,.01,false,.35,1.81);play('break',.43,null,.81,.15)}
 },
 finale(phase){
  if(phase==='rise'){play('gate',.26,null,.82,0,false,.37,2.5);play('crumble',.34,null,.83)}
  if(phase==='open'){play('break',.55,null,.82);play('fall',.31,null,.89,.13);play('chips',.18,null,1.07,.38)}
  if(phase==='reveal'){play('glass',.31,null,.93);play('glass',.18,null,1.16,.37);play('glass',.12,null,1.39,.91)}
 },
 sale(){
  prev.coins=1-(prev.coins||0)
  play('coins'+prev.coins,.84,null)
  play('coins'+(1-prev.coins),.36,null,1,.14)
 },
 reward(){play('glass',.25,null,1.03)},
 recall(){
  play('air',.32,null,1.32,0,false,1.8,1.56)
  play('glass',.28,null,1.14,.46)
  play('glass',.18,null,1.36,.69)
 },
 locked(){
  play('steel',.45,null,.89)
  play('steel',.36,null,.64,.115)
 },
 rebound(p){
  // A hard stop and a short, lower metal rattle. No ore chips or success chime.
  play('strike',.43,p,.77)
  play('steel',.86,p,.92,.008)
  play('steel',.34,p,.71,.137)
 },
 step(water){play(water?'wet':'boots',water?.32:.26);play(water?'splash':'shale',.124,null,.95,.028)},
 impact(i,breaks,p,power=0){
  if(power>=3)play('motor',.24,p,.94+(power-3)*.054)
  const r=.87+.035*Math.min(i,6)
  play('strike',power>=3?.55:.91,p,r)
  play('steel',.52,p,r,.008);play('chips',.33,p,.9,.056)
  if(breaks){
    play('break',.72,p,.88,.041);play('crumble',.54,p,.91,.079);play('fall',.32,p,1.05,.085)
  }
 },
 update(camera){
  if(!live)return
  const now=offline?playhead:ac.currentTime
  const l=ac.listener,p=camera.position,d=camera.getWorldDirection(p.clone())
  for(const k of ['x','y','z']){
   l['position'+k.toUpperCase()].setValueAtTime(p[k],now)
   l['forward'+k.toUpperCase()].setValueAtTime(d[k],now)
  }
  wet.gain.setValueAtTime(outdoor?.043:.17+.16*Math.max(0,1-Math.hypot(p.x,p.z)/14),now)
  if(!outdoor&&currentLevel<4&&now>next){
   next=now+1.8+Math.random()*5.2
   play('drip',.17,{x:p.x+Math.random()*14-7,y:.4,z:p.z-5},.92)
  }
 }}
}
