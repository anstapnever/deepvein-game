import {aimForTest} from './aim-input.mjs'
import {browser} from './machine.mjs'
import {preview} from 'vite'
import fs from 'node:fs'
const extra=process.argv.find(x=>['crystal','ice','lava'].includes(x))
const flooded=!!extra||process.argv.includes('--mine')
const quarry=process.argv.includes('--quarry')
const boss=process.argv.includes('--guardian')
const finale=boss&&process.argv.includes('--finale')
const recordHUD=process.argv.includes('--hud')
const capture=recordHUD||process.argv.includes('--record')
const host=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,520)))
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,320))})
 if(!capture){
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  await cdp.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:6250000,uploadThroughput:6250000,latency:20})
 }
 if(process.argv.includes('--reel'))await p.addInitScript(()=>localStorage.setItem('deepvein.music','off'))
 await p.goto('http://127.0.0.1:4173/'+(extra?'?tour='+extra:flooded?'?tour':quarry?'?quarry':'?cave')+(capture?'&capture':''),{waitUntil:'commit'})
 await p.waitForFunction(()=>window.deep?.frames.length>1,null,{timeout:55000})
 const init=await p.evaluate(async()=>{
  const playable=performance.now()
  const total=()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((a,e)=>a+e.transferSize,0)/1e6
  const mb=total()
  await deep.detailed
  const detailed=performance.now()
  await deep.sound.enable()
  const a=await navigator.gpu?.requestAdapter()
  return {gpu:deep.gpu,fallback:a?.info.isFallbackAdapter,ms:playable,first:deep.ready,mb,full:total(),detailed}
 })
 console.log(init)
 await p.waitForTimeout(1300)
 if(recordHUD){
  fs.mkdirSync('temp/ui-frames',{recursive:true})
  await p.mouse.click(900,450)
  let savedImpact=false
  await p.exposeFunction('captureHUD',async (i,hurt)=>{
   if(hurt&&!savedImpact){
    fs.mkdirSync('deliverables/action',{recursive:true})
    await p.screenshot({path:'deliverables/action/damage.png'})
    savedImpact=true
   }
   await p.screenshot({path:'temp/ui-frames/'+i+'.jpg',type:'jpeg',quality:96,timeout:12000})
  })
 }
 if(boss){
  await p.addScriptTag({content:"window.trackForTest="+aimForTest.toString()})
  await p.keyboard.press('b')
  await p.locator('button[data-id="start"]').click()
  await p.waitForFunction(()=>deep.duel.round&&!deep.ui.entering)
  // Only record the last few hits and the cinematic in the temporary tour.
  if(finale&&capture&&extra==='lava')await p.evaluate(()=>{deep.duel.round.core.hp=90})
  if(!capture)await p.waitForFunction(()=>deep.duel.round?.time>.88)
 }
 const run=await p.evaluate(async ([record,boss,finale])=>{
   const {key,aim,player,frames,sound}=deep
   const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
   const draws=[],trace=[],times=[]
   frames.length=0
   let sign=1
   function input(t){
    if(boss){
     const {duel}=deep
     if(finale&&(!duel.round||duel.round.finale)){deep.mine(false);key.clear();return}
     if(!duel.round)throw Error('Arena exited early')
     const p=player.position
     if(p.x*sign>4.4)sign=-sign
     key.clear()
     window.trackForTest()
     if(t>.95)key.add(sign>0?'KeyD':'KeyA')
     const dist=Math.hypot(p.x,p.z-duel.base+3.8)
     if(dist<8.7)key.add('KeyS')
     if(dist>10.6)key.add('KeyW')
       if(t>3.2&&t<8.44)key.add('ShiftLeft')
     for(const m of duel.round.marks){
      const gap=Math.hypot(p.x-m.x,p.z-duel.base-m.z)-m.r
      if((!record||t>3.2)&&m.kind==='wave'&&gap>1.8&&gap<3.6)key.add('Space')
     }
     deep.mine(t>.57)
     return
    }
    if(deep.ui?.profile.zone>=2){
     const {x,z}=deep.field.nodes[0].position
     const pos=player.position
     const heading=Math.atan2(x,9.16-z)
     const init=deep.ui.profile.zone===2?.138:-.104
     const a=init+(heading-init)*ease((t-.33)/1.1)+2.91*ease((t-2.11)/1.71)-3.98*ease((t-4.12)/2.8)+2.7*ease((t-7)/4.7)
     aim(a,.16-.31*ease((t-1)/1.08)+.21*ease((t-4.32)/2)-.245*ease((t-7.76)/2.19))
     key.clear()
     if(t>1.5&&t<2.25&&Math.hypot(pos.x-x,pos.z-z)>1.27)key.add('KeyW')
     if(t>5.1&&t<5.72)key.add('KeyS')
     if(t>6.9&&t<7.88)key.add('KeyD')
     deep.mine(t>2.24&&t<4.45)
     return
    }
    if(deep.ui?.profile.zone===1){
      const p=deep.player.position
      const look=-.104+.312*ease((t-.46)/1.23)-.94*ease((t-2.11)/.94)+.56*ease((t-4.07)/1.24)-.8*ease((t-6.28)/1.82)+2.11*ease((t-8.51)/3.55)
      const tilt=.093-.35*ease((t-.97)/1.01)+.362*ease((t-4.31)/1.35)+.11*ease((t-6.43)/1.52)-.27*ease((t-8.32)/2.97)
      aim(look,tilt)
      key.clear()
      if(t>1.63&&t<2.29&&Math.hypot(p.x-.81,p.z-5.33)>1.33)key.add('KeyW')
      if(t>5.08&&t<6.34){
       key.add('KeyW');if(t<5.52)key.add('KeyA')
       if(t>5.35&&t<5.96)key.add('ShiftLeft')
      }
      if(t>9.89&&t<10.62)key.add('KeyD')
      deep.mine(t>2.44&&t<4.25)
      return
    }
    if(deep.field){
      const n=deep.field.nodes[0]
      const p=deep.player.position
      const look=.029+.288*ease((t-.51)/.81)+.725*ease((t-4.52)/1.41)-1.75*ease((t-6.31)/1.37)+.58*ease((t-7.78)/.98)+.21*ease((t-9.15)/1.85)+1.25*ease((t-10.38)/1.99)
      const tilt=.028-.267*ease((t-.72)/1.12)+.214*ease((t-4.14)/1.73)-.118*ease((t-5.98)/.8)+.176*ease((t-7)/2.7)+.107*ease((t-10.36)/2)
      aim(look,tilt)
      key.clear()
      if((t>1.32&&t<2.19&&Math.hypot(p.x-n.position.x,p.z-n.position.z)>1.32)||(t>5.86&&t<6.37)||(t>7.48&&t<10.7&&p.z> -5.2)){
       key.add('KeyW');if(t>7.46)key.add('ShiftLeft')
      }
      deep.mine(t>2.19&&t<4.48)
      if(t>10.18&&!deep.ui.profile.sales)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))
      return
    }

    const pt=player.position
     let a=.212-.508*ease((t-.58)/1.17)+.253*ease((t-2.24)/.71)+1.25*ease((t-5.9)/1.6)-1.41*ease((t-7.93)/2.16)+.32*ease((t-10.55)/1.9)
     let h=.064-.156*ease((t-.53)/1.46)-.179*ease((t-2.07)/.9)+.208*ease((t-5.98)/1.8)-.118*ease((t-8.04)/1.03)+.79*ease((t-9.48)/2.84)
     aim(a,h)
     const run=(t>1.65&&t<2.6&&pt.z>5.69)||(t>7.36&&t<8.18)||(t>9.22&&t<9.95)
     if(run){key.add('KeyW');if(t<9)key.add('ShiftLeft');else key.delete('ShiftLeft')}else key.clear()
     deep.mine(t>3.05&&t<5.56)

   }
   const canvas=document.querySelector('canvas')
   let framesEncoded=0
   const chunks=[]
   if(record){
    const cfg={codec:'avc1.64002a',width:1920,height:1080,bitrate:31000000,framerate:60,latencyMode:'realtime',avc:{format:'annexb'}}
    if(!(await VideoEncoder.isConfigSupported(cfg)).supported)throw Error('No H.264 encoder')
    let failed=null
    const encoder=new VideoEncoder({output:c=>{const a=new Uint8Array(c.byteLength);c.copyTo(a);chunks.push(a);framesEncoded++},error:e=>failed=e})
    encoder.configure(cfg)
    for(let i=0;i<750;i++){
      await new Promise(requestAnimationFrame)
      input(i/60)
      deep.frame(i)
      if(window.captureHUD){await window.captureHUD(i,boss&&deep.duel.round?.hurt>.32&&deep.duel.round?.hurt<.46);framesEncoded++;continue}
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1000000/60),duration:16667})
      encoder.encode(frame,{keyFrame:i%120===0});frame.close()
      if(encoder.encodeQueueSize>5)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
      if(failed)throw failed
    }
    if(finale&&(deep.duel.round||deep.ui.profile.geodes<3))throw Error('Missing finale or return')
    await encoder.flush();encoder.close()
    if(framesEncoded!==750)throw Error('Encoded '+framesEncoded)
    const audio=await sound.render()
    const interleaved=new Float32Array(audio.length*2)
    for(let channel=0;channel<2;channel++){
     const plane=audio.getChannelData(channel)
     for(let j=0;j<audio.length;j++)interleaved[2*j+channel]=plane[j]
    }
    window.tracks=[new Uint8Array(await new Blob(chunks).arrayBuffer()),new Uint8Array(interleaved.buffer)]
    return {hits:deep.state()[0],sales:deep.ui?.profile.sales,framesEncoded,sizes:tracks.map(a=>a.length)}
   }
   const start=performance.now()
   await new Promise(resolve=>{
    function frame(){
     const t=(performance.now()-start)/1000,pt=player.position
     if(t>=12.5){resolve();return}
     input(t)
     if(Math.floor(t*2)>=trace.length)trace.push([+t.toFixed(1),+pt.x.toFixed(2),+pt.z.toFixed(2),deep.state()[0]])
     draws.push(deep.info()[0]);times.push(performance.now()-start)
     requestAnimationFrame(frame)
    }requestAnimationFrame(frame)
   })
   const result={hits:deep.state()[0],mined:deep.ui?.profile.mined,sales:deep.ui?.profile.sales,trace,avg:times.length/12.5,fps:Array.from({length:12},(_,i)=>times.filter(t=>t>=1000*i&&t<1000*(i+1)).length),maxdt:Math.max(...frames),slow:frames.map((dt,i)=>[Math.round(times[i]||0),+dt.toFixed(1)]).filter(x=>x[1]>30).slice(0,15),drawMin:Math.min(...draws),drawMax:Math.max(...draws),drawAvg:draws.reduce((a,b)=>a+b,0)/draws.length}
   return result
 },[capture,boss,finale])
 console.log(JSON.stringify(run))
 fs.writeFileSync('temp/'+(finale?'finale-':boss?'boss-':'')+(extra?extra+'-':flooded?'mine-':quarry?'quarry-':'')+(capture?'capture':'benchmark')+'.json',JSON.stringify({...init,...run},null,2))
 if(process.argv.includes('--compare')&&!capture){
  // Alternate on/off, then off/on to reduce bias from transient load.
  const samples=[]
  for(const visible of [true,false,false,true]){
   if(await p.locator('main:not([hidden]) aside').isVisible()!==visible)await p.keyboard.press('F1')
   await p.waitForTimeout(350)
   const fps=await p.evaluate(async()=>{
    const t=performance.now()
    let n=0
    while(performance.now()-t<3000){await new Promise(requestAnimationFrame);n++}
    return n*1000/(performance.now()-t)
   })
   samples.push({visible,fps})
  }
  console.log('Stationary HUD comparison',samples)
  fs.writeFileSync('temp/ui-ab.json',JSON.stringify(samples,null,2))
 }
 if(capture)for(const [index,file] of ['play.h264','mix.f32'].entries()){
  if(recordHUD&&index===0)continue
  const fd=fs.openSync('temp/'+file,'w')
  for(let i=0;i<run.sizes[index];i+=524288){
   const str=await p.evaluate(([i,n])=>{const bytes=tracks[n];let r='';for(let k=i;k<Math.min(i+524288,bytes.length);k+=32768)r+=String.fromCharCode(...bytes.subarray(k,k+32768));return btoa(r)},[i,index])
   fs.writeSync(fd,Buffer.from(str,'base64'))
  }
  fs.closeSync(fd)
 }
 if(!boss&&(flooded?(run.hits<3||(!capture&&run.mined!==1)):run.hits!==5||quarry&&(run.sales!==1||!capture&&run.mined!==1)))throw new Error('Incomplete mining route.')
}finally{await b.close();await host.close()}
