import './combat.css'
import {resetDialog} from './reset.js'
import {bindFullscreen} from './fullscreen.js'
import {protectRun} from './runGuard.js'
import {prefs,keyName} from './preferences.js'
import {settingsPanel} from './settings.js'
import {trail,visited,inReach} from './guide.js'
import {survey} from './survey.js'
import {sellUpgrade,redeemGeodes,bosses,cleared,gloves,armors,zones,track,orders,deliver,restore,saveKey,loadCount,tools,packs,inspect,offer,priceFor,minerals,goal,buy,next,sell} from './progression.js'
import './quarry.css'

import {money,number,menuView,coin,sack,padlock,fist,pick} from './menus.js'
const label=k=>keyName(prefs.keys[/^\d$/.test(k)?'Digit'+k:'Key'+k]||k)
const keycap=k=>'<kbd>'+label(k)+'</kbd>'
const progress=(total,done)=>'<svg width="'+total*17+'" height="18" style="width:'+total*17+'px;height:18px" viewBox="0 0 '+total*17+' 18">'+Array.from({length:total},(_,i)=>'<path d="M'+(8+i*17)+' 2l6 7-6 7-6-7z" fill="'+(i<done?'#ffde92':'none')+'" stroke="#ffde92"/>').join('')+'</svg>'
let saved
export function read(){
 try{saved=localStorage.getItem(saveKey);return restore(saved)}catch{return restore(null)}
}
export function frontier({duel,challenge,prepareArena,prepareLift,resetGrip,scene,ground,solids,player,canvas,sound,camp,release,equip,profile,zone,isActive,ride,tour}){
 const place=zones[zone].name
 let book=zone
 const hud=document.createElement('main')
 hud.hidden=true;document.body.append(hud)
 hud.innerHTML='<aside><div class="wallet">'+coin+'<strong id="money"></strong><i></i>'+sack+'<strong id="bag"></strong></div><small class="objective"></small></aside><div id="interaction"></div><div id="toast"></div><div id="reward"></div><div id="way"></div><div id="shade" hidden><section role="dialog" aria-modal="true" aria-labelledby="menuTitle" tabindex="-1"></section></div>'
 hud.insertAdjacentHTML('beforeend','<div id="slots"><span>1'+pick+'</span><span>2'+fist+'</span></div><div id="boss" hidden><div class="overline">Guardian</div><h2></h2><div class="health"><i></i></div><div class="move"></div></div><div id="vital" hidden><span></span><small></small><div class="health"><b></b><i></i></div><strong></strong></div>')
 hud.insertAdjacentHTML('beforeend','<div class="reticle" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M4 16h5m14 0h5M16 4v5m0 14v5"/><path class="pin" d="M16 13.5l2.5 2.5-2.5 2.5-2.5-2.5Z"/><path class="hit" d="M5 5l5 5m12 12 5 5M5 27l5-5M22 10l5-5"/></svg></div>')
 hud.insertAdjacentHTML('beforeend','<div class="summit" hidden><div><span>DEEPVEIN &nbsp; / &nbsp; 800 M BELOW</span><strong>Heart of the Mountain</strong><em></em></div><small></small></div>')
 const summit=hud.querySelector('.summit')
 const recall=document.createElement('div')
 recall.className='recall'
 recall.hidden=true
 recall.innerHTML='<div role="status"><span></span><strong>Guardian defeated</strong><small>Returning to '+zones[zone].name+'</small></div>'
 hud.append(recall)
 let arrival=0
 const reticle=hud.querySelector('.reticle')
 const scanner=survey(hud,profile)
 const guidePath=trail({hud,scene,camp,ground,solids,profile})
 let destination=null,entering=false
 if(tour)hud.querySelector('aside').insertAdjacentHTML('beforeend','<em>PREVIEW   ·   Progress is temporary</em>')
 const find=s=>hud.querySelector(s)
 const shade=find('#shade'),panel=find('section'),tip=find('#interaction'),reward=find('#reward'),toast=find('#toast'),way=find('#way')
 let station=null,page='',coins=profile.coins,txt='',duration=0,age=2,origin,attached=false,warning=false,hidden=false
 shade.insertAdjacentHTML('afterbegin','<div class="screenTools" hidden><button type="button" class="expand"></button><span role="status"></span></div>')
 const screenTools=find('.screenTools')
 bindFullscreen(screenTools.querySelector('button'),screenTools.querySelector('[role=status]'))
 const settings=settingsPanel(panel,()=>{menu('pause');layout()})
 const plates=find('#slots'),banner=find('#boss'),life=find('#vital')
 const foe=bosses[zone]
 const damage=life.querySelector('strong'),trailHP=life.querySelector('b'),guard=life.querySelector('small')
 const bossBar=find('#boss i'),heart=find('#vital i'),callout=find('.move')
 const text=(el,str)=>{if(el.textContent!==str)el.textContent=str}
 function layout(){
  for(const [i,s] of [...plates.children].entries())s.firstChild.textContent=label(String(i+1))
  reticle.classList.toggle('spell',duel.slot===2)
  reticle.hidden=false
  reticle.classList.remove('impact')
  plates.dataset.slot=duel.slot
  plates.style.setProperty('--gem','#'+gloves[profile.glove].color.toString(16).padStart(6,'0'))
  hud.classList.toggle('combat',!!duel.round)
  if(!duel.round){hud.classList.remove('epilogue','wounded');summit.hidden=true}
  banner.hidden=life.hidden=!duel.round
  if(!duel.round)return
  text(find('#boss h2'),foe.name)
  text(find('#boss .overline'),'Level '+number(zone)+'   ·   Guardian')
 }
 function finish(won,first){
  layout();refresh()
  if(won){
   arrival=.88
   recall.hidden=false
   recall.classList.add('landed')
   recall.style.setProperty('--veil',1)
   hud.classList.add('returning')
   duration=0
  }
  if(won&&first&&zone===4){say('Three geodes earned   ·   '+label('Tab')+'  Field pack');return}
  if(!won)say('Back at the mine · Press '+label('B')+' to retry')
 }
 layout()
 equip(profile.tool)
 function say(str){toast.classList.remove('blocked');toast.textContent=str;duration=2.65}
 function tooHard(id,required){
  say('')
  toast.classList.add('blocked')
  const price=required.id===profile.tool+1?' · '+money(required.cost):''
  toast.innerHTML='<strong>'+minerals[id].name+' is too hard for your '+(profile.tool<=2?'pickaxe':'tool')+'</strong><span>Upgrade to the '+required.name+' at the Outfitter'+price+'</span>'
  duration=3.4
 }
 const count=()=>loadCount(profile),capacity=()=>packs[profile.pack].capacity
 function availableGoal(){
  const item=goal(profile)
  if(item?.kind==='lift'&&!next(profile,'lift'))return null
  return item
 }
 function refresh(){
  layout()
  const nextGoal=availableGoal()??{kind:'lift'}
  find('#bag').textContent=count()+' / '+capacity()
  find('#money').textContent=money(Math.round(coins))
  find('#bag').classList.toggle('full',count()===capacity())
  find('.objective').textContent=count()===capacity()?'Pack full   ·   Return to the exchange':
   zone===4&&!cleared(profile)?label('B')+'   ·   Defeat '+foe.name:
   nextGoal.kind==='lift'&&zone!==profile.deepest?'Visit level '+number(profile.deepest)+' to progress':
   nextGoal.kind==='lift'&&!cleared(profile,profile.deepest)?'Defeat '+bosses[zone].name+'  ['+label('B')+']':
   nextGoal?.kind==='lift'&&nextGoal.cost==null?'All five guardians defeated':
   nextGoal?.kind==='lift'?'Lift to level '+number(nextGoal.id)+'  ·  '+money(nextGoal.cost):
   'Next  ·  '+nextGoal.name+'  ·  '+money(nextGoal.cost)
 }
 refresh()
 function save(){
  try{
   if(!tour){
    if(localStorage.getItem(saveKey)!==saved){
     say('Another tab has newer progress. Reload to resume.')
     hud.classList.add('stale')
     return
    }
    const data=JSON.stringify(profile)
    localStorage.setItem(saveKey,data);saved=data
   }
  }
  catch{warning=true}
  refresh()
 }
 function notify({id,first,geode,quantity},pos){
  const m=minerals[id]
  if(zone===1)profile.guide|=visited.rock
  save()
  origin=pos.clone();age=0
  reward.textContent='+'+money(quantity*priceFor(profile,id))+'   '+m.name+(quantity>1?' ×'+quantity:'')
  if(geode)say('Geode found   ·   Cash in with '+label('Tab'))
  else if(first)say(m.name+'   ·   New mineral identified')
 }
 function discuss(){
  station=camp.stations.find(o=>inReach(o,player.position))
  if(!station)return
  if(station.kind==='sell'){
   const value=sell(profile)
   if(value){
    save();say('Sold ore   +'+money(value)+(profile.coins>=82&&profile.tool===0?'   ·   Visit the outfitter →':''));sound.sale()
   }else say('Your pack is empty')
   return
  }
  if(station.kind==='shop')profile.guide|=visited.shop
  if(station.kind==='orders'){
   if(zone===0)profile.guide|=visited.orders
   if(zone===1&&(profile.guide&visited.scan)&&(profile.guide&visited.rock)&&!(profile.guide&visited.done)){
    profile.guide|=visited.done
    say('Field guide complete. The next discovery is yours. You’ve got this!')
   }
  }
  if(['orders','shop'].includes(station.kind))save()
  menu(station.kind)
 }
 function menu(name){
  scanner.reset()
  if(name==='pack'&&page!=='pack'){
   book=zone
   if(toast.textContent.startsWith('Geodes exchanged'))toast.textContent=''
  }
  const old=page===name?document.activeElement?.dataset.id:null
  page=name;shade.hidden=!name
  if(isActive())protectRun(!name)
  screenTools.hidden=name!=='pause'
  screenTools.querySelector('[role=status]').textContent=''
  if(!name){
   if(toast.textContent.startsWith('Field guide complete'))duration=6
   return
  }
  attached=false;free(false);waitForEscUp=false
  release()
  if(document.pointerLockElement)document.exitPointerLock()
  if(name==='lift')prepareLift()
  if(name==='confirm')prepareLift(destination)
  panel.dataset.menu=name
  if(name==='reset'){panel.scrollTop=0;resetDialog(panel,saved,()=>menu('pause'));return}
  if(name==='settings'){settings.open();panel.focus({preventScroll:true});return}
  panel.innerHTML=menuView(name,{profile,zone,book,destination,tour,music:sound.musicOn,message:toast.textContent,battle:!!duel.round})
  const previous=old&&panel.querySelector('button[data-id="'+old+'"]:enabled')
  if(!previous)panel.scrollTop=0
  ;(previous||panel).focus({preventScroll:true})
 }
 async function lock(){
  if(page||requesting||document.pointerLockElement===canvas||navigator.webdriver&&!window.virtualPointer)return
  if(document.hidden||!window.virtualPointer&&!document.hasFocus())return
  sound.enable()
  requesting=true
  try{await canvas.requestPointerLock({unadjustedMovement:true})}
  catch(err){
   if(err.name==='NotSupportedError'&&!page&&isActive()){
    try{await canvas.requestPointerLock()}catch{}
   }
  }finally{requesting=false}
 }
 // Escape isn't always an activation gesture. Use ordinary mouse deltas
 // immediately, then retry native capture on the next gameplay gesture.
 let requesting=false,freeLook=false,waitForEscUp=false,unlockAt=-Infinity
 function free(value){
  freeLook=value
  canvas.style.cursor=value?'none':''
 }
 function resume(escape=false){
  menu('')
  free(true)
  waitForEscUp=escape
  if(!escape)lock()
 }
 function keyUp(code){
  if(code!=='Escape')return
  unlockAt=-Infinity
  if(waitForEscUp&&!page&&freeLook)lock()
  waitForEscUp=false
 }
 function blur(){
  free(false);waitForEscUp=false
  if(!page&&!entering)menu('pause')
 }
 async function enterArena(){
  const overlay=document.createElement('div')
  overlay.className='ride arenaRide'
  overlay.innerHTML='<span>Level '+number(zone)+' · Guardian</span><b>'+foe.name+'</b>'+
   '<div class="combatLesson">'+keycap('2')+' Equip gauntlet &nbsp; · &nbsp; <kbd>LMB</kbd> Hold to fire</div>'+
   '<div class="rideStatus" role="status"><i></i><strong>Entering arena</strong><em></em></div>'
  document.body.append(overlay)
  entering=true
  resume()
  const frame=()=>new Promise(requestAnimationFrame)
  const earliest=performance.now()+(zone===0&&!cleared(profile)?1450:800)
  try{
   // Let the animated layer reach the compositor before the first shader compile.
   await frame();await frame()
   await prepareArena()
   challenge(true);layout()
   await frame();await frame()
   while(performance.now()<earliest)await frame()
  }finally{
   entering=false
   overlay.classList.add('arrived')
   setTimeout(()=>overlay.remove(),250)
   if(!page&&!document.pointerLockElement&&!freeLook)menu('pause')
  }
 }
 panel.addEventListener('click',e=>{
  const pref=e.target.closest('button')?.dataset.pref
  if(page==='settings'&&pref&&isActive()){settings.click(pref);return}
  const action=e.target.closest('button')?.dataset.id
  if(!action||e.target.closest('button').disabled)return
  if(!isActive())return
  if(action==='reset'&&page==='pause'&&!tour){menu('reset');return}
  if(action==='home'&&page==='pause'){location.assign(location.pathname);return}
  if(action==='keys'&&page==='pause'){menu('keys');return}
  if(action==='backPause'&&page==='keys'){menu('pause');return}
  if(action==='settings'&&page==='pause'){menu('settings');return}
  if(action==='challenge'&&!duel.round){menu('challenge');return}
  if(action==='start'&&page==='challenge'&&!duel.round&&!entering){enterArena();return}
  if(action==='retreat'&&duel.round){resume();challenge(false);layout();return}
  if(page==='lift'&&action.startsWith('floor')){
   const stop=e.target.closest('button')
   if(stop.classList.contains('gated')){
    const box=stop.nextElementSibling
    box.querySelector('strong').textContent='Level '+number(profile.deepest+1)+' locked · Complete these first'
    box.classList.add('denied')
    box.scrollIntoView({block:'nearest'})
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     box.animate([{transform:'translateX(0)'},{transform:'translateX(5px)'},{transform:'translateX(-3px)'},{transform:'translateX(0)'}],260)
    sound.locked()
    return
   }
   destination=Number(action.at(-1));menu('confirm')
  }else if(page==='confirm'&&action==='back'){
   menu('lift')
  }else if(action==='ride'&&page==='confirm'){
   menu('');attached=false;lock();ride(destination)
  }else if(action==='redeem'&&page==='pack'){
   const value=redeemGeodes(profile)
   if(value){
    save();sound.reward();say('Geodes exchanged   +'+money(value));menu('pack')
   }
  }else if(action==='nextPack'){
   book=(book+1)%(profile.deepest+1);menu(page)
  }else if(action==='close')resume()
  else if(action==='music'&&page==='pause'){sound.toggleMusic();menu('pause')}
  else if(action==='pack'&&page==='pause')menu('pack')
  else if(page==='orders'&&action.startsWith('order')){
   const order=deliver(profile,Number(action.at(-1)))
   if(order)sound.reward()
   else {track(profile,Number(action.at(-1)));profile.guide&=~visited.skip}
   save();menu('orders')
  }
  else if(page==='shop'&&action.startsWith('sell-')){
   const [,kind,tier]=action.split('-')
   if(e.detail>1||!sellUpgrade(profile,kind,Number(tier)))return
   const scroll=panel.scrollTop
   resetGrip();save();sound.reward();equip(profile.tool);menu('shop')
   panel.scrollTop=scroll
  }
  else if(page==='shop'&&buy(profile,action)){
   if(action==='tool'&&toast.classList.contains('blocked')){duration=0;toast.textContent=''}
   save();sound.reward();equip(profile.tool);menu('shop')
  }
 })
 document.addEventListener('pointerlockchange',()=>{
  if(!isActive())return
  // A click may still be requesting pointer lock when Tab opens a menu.
  if(page&&document.pointerLockElement===canvas){document.exitPointerLock();return}
  if(document.pointerLockElement===canvas){attached=true;free(false)}
  else if(attached&&!page){
   attached=false
   unlockAt=performance.now()
   menu('pause')
  }
 })
 function key(e){
  const c=e.code
  if(entering)return true
  if(c==='Escape'&&(e.repeat||performance.now()-unlockAt<100)){e.preventDefault();return true}
  if(page==='settings')return settings.key(e)
  if(freeLook&&!page&&!e.repeat&&!['Escape','Tab','KeyB','KeyE'].includes(c))lock()
  if(['Tab','Escape','F1'].includes(c))e.preventDefault()
  if(page&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(c)){
   e.preventDefault()
   const items=[...shade.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length)
   const i=items.indexOf(document.activeElement)
   const next=c==='ArrowDown'||c==='ArrowRight'
   items[(i<0?(next?0:items.length-1):i+(next?1:-1)+items.length)%items.length].focus()
   return true
  }
  if(e.repeat){if(page&&['Enter','Space'].includes(c))e.preventDefault();return !!page}
  if(c==='F1'){hidden=!hidden;hud.classList.toggle('clean',hidden);return true}
  if(!page&&duel.round?.state==='won'){
   if(c==='KeyE'&&duel.round.finale&&duel.round.elapsed>.65)duel.round.skip=true
   return true
  }
  if(c==='Escape'||c==='Tab'){
   if(c==='Tab'&&duel.round)return true
   if(page==='reset'||page==='keys')menu('pause')
   else if(c==='Escape'&&page==='confirm')menu('lift')
   else if(c==='Tab'&&page==='pause')menu('pack')
   else if(page)resume(c==='Escape')
   else menu(c==='Tab'?'pack':'pause')
   return true
  }
  if(page==='pause'&&c==='KeyM'){sound.toggleMusic();menu('pause');return true}
  if(c==='KeyB'&&!duel.round&&(!page||page==='pause'||page==='lift')){menu('challenge');return true}
  if(page)return true
  if(['Digit1','Digit2','Numpad1','Numpad2'].includes(c)){
   const slot=Number(c.at(-1))
   if(slot!==duel.slot){resetGrip();duel.choose(slot);layout();if(!duel.round)say(slot===2?gloves[profile.glove].name:tools[profile.tool].name)}
   return true
  }
  if(duel.round&&['KeyH','KeyQ','KeyE'].includes(c))return true
  if(c==='KeyM'){say(sound.toggleMusic()?'Music on':'Music off');return true}
  if(c==='KeyH'){
   if(profile.guide&visited.done&&!orders(profile).some(o=>o.tracked))profile.guide=0
   else profile.guide^=visited.skip
   save();return true
  }
  if(c==='KeyQ'){
   if(scanner.trigger(player.position)){if(zone===1&&!(profile.guide&visited.scan)){profile.guide|=visited.scan;save()}sound.reward();say('Scanning nearby seams')}
   else say('Scanner ready in '+scanner.remaining()+' s')
   return true
  }
  if(c==='KeyE'){discuss();return true}
  return false
 }
 function hint(s){
  if(s===txt&&tip.style.opacity)return
  tip.innerHTML=txt=s;tip.style.opacity=s?'1':'0'
 }
 // Warm up the glyphs, small rotated pips and translucent overlay passes
 // behind the loading screen. Otherwise Chrome compiles these on first use.
 async function prime(){
  hud.hidden=false
  const wait=()=>new Promise(requestAnimationFrame)
  toast.textContent='Sunset Quarry';way.textContent='Sell   18 m'
  reward.textContent='+$9   Malachite'
  toast.style.transition=tip.style.transition='none'
  for(let i=0;i<6;i++){
   hint('Malachite   ·   Hold LMB   '+progress(5,i))
   toast.style.opacity=(i+1)/6;reward.style.left='52%';reward.style.top='40%';reward.style.opacity=.82
   way.style.top='32%';way.style.left='45%'
   await wait()
  }
  toast.textContent='';toast.style.opacity=0;way.hidden=reward.hidden=true
  hint('');await wait()
  // Draw one real sheet behind the title. Chrome's first raster of the
  // gradients and glyphs can otherwise block the first actual lift interaction.
  shade.inert=true
  shade.hidden=false
  panel.dataset.menu='lift'
  panel.innerHTML=menuView('lift',{profile,zone,book,tour})
  for(let i=0;i<4;i++)await wait()
  shade.hidden=true
  shade.inert=false
  panel.replaceChildren()
  delete panel.dataset.menu
  toast.style.transition=tip.style.transition=''
 }
 const exchange=camp.stations.find(o=>o.kind==='sell')
 function update(dt,p,n,camera,nodes){
  if(page)return
  if(arrival){
   arrival=Math.max(0,arrival-dt)
   recall.style.opacity=Math.min(1,arrival/.75)
   if(!arrival){
    recall.hidden=true
    recall.classList.remove('landed')
    hud.classList.remove('returning')
    recall.style.opacity=''
   }
  }
  const round=duel.round
  if(round){
   guidePath.step(dt,p,nodes,true)
   if(round.finale){
    const t=round.elapsed||0
    if(summit.hidden){
     summit.hidden=false;hud.classList.add('epilogue')
     text(summit.querySelector('em'),round.first?'All five guardians defeated   ·   +3 geodes':'The Heartkeeper has fallen')
    }
    text(summit.querySelector('small'),t>.65?label('E')+'   ·   Skip':'')
    summit.style.setProperty('--reveal',Math.min(1,Math.max(0,(t-5.23)/.92)))
    summit.style.setProperty('--veil',Math.min(1,Math.max((round.skipFade||0)/.42,(t-9.88)/.54)))
    return
   }
   if(round.state==='won'){
    if(recall.hidden){
     recall.hidden=false
     recall.querySelector('span').textContent=foe.name
     hud.classList.remove('wounded')
     hud.classList.add('returning')
    }
    const feet=p.clone().project(camera)
    recall.style.setProperty('--x',(1+feet.x)*50+'%')
    recall.style.setProperty('--y',(1-feet.y)*50+'%')
    const t=Math.min(1,Math.max(0,((round.returnTime||0)-1.31)/.91))
    recall.style.setProperty('--veil',t*t*(3-2*t))
    return
   }
   const live=round.state==='live'
   reticle.hidden=!live
   reticle.classList.toggle('impact',round.confirm>0)
   const title=live?foe.name:'Try again'
   text(find('#boss h2'),title)
   text(callout,live?(round.shield?'Break the orbiting wards':round.action||'Aim with the mouse · Hold LMB to fire'):'All ore and gear kept')
   text(find('#vital span'),round.life+' HP')
   text(guard,armors[profile.armor].guard+'% defense')
   life.classList.toggle('critical',round.life<=30)
   const recent=round.hurt/.61
   damage.hidden=!recent
   if(recent){
    text(damage,'−'+round.loss+' HP')
    damage.style.opacity=Math.min(1,recent*2.5)
    damage.style.transform='translateY('+((recent-1)*1.05)+'em)'
    hud.style.setProperty('--sting',Math.min(1,recent*1.3)**2)
   }
   trailHP.style.transform='scaleX('+((round.life+(round.loss||0)*Math.min(1,recent*1.65))/100)+')'
   heart.style.transform='scaleX('+round.life/100+')'
   bossBar.style.transform='scaleX('+round.core.hp/foe.hp+')'
   hud.classList.toggle('wounded',recent>0)
   const teach=zone===0&&round.time<7&&!cleared(profile)
   hint(live&&(duel.slot===1||teach)?keycap('2')+' Gauntlet &nbsp; · &nbsp; Hold <kbd>LMB</kbd> to fire':'')
   return
  }
  scanner.step(dt,p,camera,nodes)
  const focus=guidePath.step(dt,p,nodes,hidden)
  duration-=dt;age+=dt
  coins+=(profile.coins-coins)*Math.min(1,dt*12)
  if(Math.abs(coins-profile.coins)<.25)coins=profile.coins
  const shown=money(Math.round(coins))
  if(find('#money').textContent!==shown)find('#money').textContent=shown
  toast.style.opacity=Math.min(1,Math.max(0,duration*3))
  if(warning){say('Storage unavailable   ·   Progress is temporary');warning=false}
  station=camp.stations.find(o=>inReach(o,p))
  if(station){
   const text={sell:'Sell ore   '+money(offer(profile)),shop:'Outfitter',lift:zone===4?'Mine lift · Change level':'Next level · Mine lift',orders:'Contracts'}
   hint(keycap('E')+' '+text[station.kind])
  }else if(duel.slot===2)hint(n?keycap('1')+' Switch to mining':keycap('B')+' Challenge '+foe.name)
  else if(n){
   const {hits,error,required}=inspect(profile,n.id)
   if(required)hint('<span class="locked-ore">'+padlock+minerals[n.id].name+' · '+error+'</span>')
   else hint(minerals[n.id].name+'   ·   '+(error||('Hold LMB   '+progress(hits,n.damage))))
  }else if(!attached&&!freeLook&&!document.pointerLockElement)hint('Click to explore')
  else if(profile.mined===0&&!focus&&!(profile.guide&visited.skip))hint(keycap('Q')+' Scan for ore')
  else hint('')
  const guide=station?.kind!=='sell'&&count()>0&&(profile.sales===0||count()===capacity()||offer(profile)+profile.coins>=availableGoal()?.cost)
  let target=exchange
  if(!count()&&['pack','tool'].includes(availableGoal()?.kind)&&profile.coins>=availableGoal().cost)target=camp.stations.find(o=>o.kind==='shop')
  if(!zone&&!profile.deepest&&tools[profile.tool].power>=2&&profile.coins>=next(profile,'lift').cost&&profile.pack>=1)target=camp.stations.find(o=>o.kind==='lift')
  if(focus)target=focus
  const show=focus?Math.hypot(target.x-p.x,target.z-p.z)>2.65:guide||(target!==exchange&&station!==target)
  way.hidden=!show
  if(show){
   const v=p.clone().set(target.x,focus?Math.max(0,ground(target.x,target.z))+1.66:4.74,target.z).project(camera)
   const dir=v.x*(v.z>1?-1:1)
   const d=Math.round(Math.hypot(target.x-p.x,target.z-p.z))
   const left=dir<-.82||(v.z>1&&dir<0),right=dir>.82||v.z>1
   const caption=(left?'‹  ':'')+(focus?(focus.kind==='lift'?'Next level   ':''):(target===exchange?'Sell':target.kind==='lift'?(zone===4?'Lift':'Next level'):'Gear')+'   ')+d+' m'+(!left&&right?'  ›':'')
   if(way.textContent!==caption)way.textContent=caption
   way.style.left=(left?9:right?91:50+50*v.x)+'%'
   way.style.top=(left||right?45:Math.min(78,Math.max(19,50-50*v.y)))+'%'
  }
  reward.hidden=age>1.1
  if(!reward.hidden){
   const v=origin.clone();v.y+=1.58+age*.83;v.project(camera)
   reward.style.left=(50+50*v.x)+'%';reward.style.top=(50-50*v.y)+'%'
   reward.style.opacity=v.z>1?0:Math.min(1,(1.1-age)*3.1)
  }
 }
 function activate(){
  document.body.append(hud)
  protectRun(!page)
  hud.hidden=false;station=null;book=zone;age=2;duration=0;coins=profile.coins
  attached=document.pointerLockElement===canvas
  layout();refresh();equip(profile.tool);hint('')
 }
 return {profile,key,keyUp,blur,lock,get freeLook(){return freeLook},get entering(){return entering},get editing(){return page==='settings'},finish,notify,tooHard,update,prime,activate,save,say,hide(){protectRun(false);attached=false;free(false);scanner.reset();release();hud.remove()},get paused(){return !!page}}
}
