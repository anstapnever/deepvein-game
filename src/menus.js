import {tradeIn,geodeValue,zones,gloves,armors,bosses,cleared,liftNeeds,maxTier,tools,packs,next,minerals,offer,orders,loadCount,liftPrices} from './progression.js'
import {gem,ridge} from './engraving.js'

export const money=n=>'$'+n.toLocaleString('en-US')
export const number=id=>String(id+1).padStart(2,'0')
export const glyph=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.55"><path d="'+d+'"/></svg>'
export const sack=glyph('M6 8V5l4-3h4l4 3v3M4 11q0-4 4-4h8q4 0 4 4v10H4zM8 21v-7h8v7M10 7v3h4V7')
export const coin=glyph('M12 2l8.5 5v10L12 22l-8.5-5V7z M12 6l4 6-4 6-4-6z')
export const fist=glyph('M5 13V6a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v8l2-3q2-2 3 0l-4 8-2 2v2H7v-3l-3-5zM11.5 12l2.6 3-2.6 3-2.6-3z')
const shield=glyph('M12 2 21 5V11Q21 18 12 22Q3 18 3 11V5Z M12 5V18 M6 8L12 10 18 8')
export const pick=glyph('M4 20L16 6M7 4Q17 3 20 17L12 9Z')
export const padlock=glyph('M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3')
const arrow=glyph('M9 6l6 6-6 6')
const marker=glyph('M12 2 19 12 12 22 5 12ZM12 9l2 3-2 3-2-3Z')
const depth=id=>id?'−'+zones[id].depth+' m':'Surface'
const stone=m=>gem('#'+m.color.toString(16).padStart(6,'0'),m.id)
const row=(l,r)=>'<div class="row"><span>'+l+'</span><b>'+r+'</b></div>'
const btn=(id,title,caption='',disabled=false,cls='')=>'<button type="button" class="'+cls+'" '+(disabled?'disabled':'')+' data-id="'+id+'">'+title+'<span class="end">'+caption+'</span></button>'
const title=(main,sub)=>'<span class="item">'+main+'<span class="sub">'+sub+'</span></span>'
import {keyName,prefs,instructions} from './preferences.js'
const keyTitle=k=>k==='WASD'?instructions(k):keyName(prefs.keys[k==='Shift'?'ShiftLeft':k.length===1?(/\d/.test(k)?'Digit':'Key')+k:k]||k)
const controls=[['Mine tool','1'],['Gauntlet','2'],['Guardian','B'],['Fire','Hold LMB'],['Move','WASD'],['Jump','Space'],['Sprint','Shift'],['Mine','Hold LMB'],['Interact','E'],['Scan','Q'],['Guide','H'],['Hide HUD','F1']]
export function menuView(name,{profile:s,zone,book,destination,tour,music,message,battle}){
 const heading=(title,sub='Level '+number(zone)+'  ·  '+zones[zone].name)=>
  '<header>'+ridge+'<div class="overline">'+sub+'</div><h1 id="menuTitle">'+title+'</h1></header>'
 const funds=()=>'<div class="ledger">'+(tour?'Preview':'Balance')+'<span>'+coin+money(s.coins)+'</span></div>'
 const enemy=bosses[zone]
 const challenge=()=>btn('challenge',marker+title(enemy.name,cleared(s)?'Defeated · Challenge again':'Level '+number(zone)+' guardian'),'<kbd>'+keyTitle('B')+'</kbd>'+arrow,false,'tracked')
 let html=''
 if(name==='lift'){
  html=heading('Mine lift','Select a destination')+funds()+'<div class="stops">'
  const missing=liftNeeds(s),canFight=missing.boss&&zone===s.deepest
  const need=(icon,task,where)=>'<div>'+icon+task+'<small>'+where+'</small></div>'
  for(const {id,name} of zones){
   const here=id===zone,owned=id<=s.deepest,locked=id>s.deepest+1
   const price=liftPrices[id],disabled=here||locked
   const gated=!owned&&!locked&&(Object.keys(missing).length||s.coins<price)
   const status=here?'You are here':owned?'Free':locked?'Locked':'Unlock '+money(price)
   const num='<span class="level"><span class="sr">Level </span>'+number(id)+'</span>'
   const last=id===zones.length-1?'  ·  Final level':''
   html+=btn('floor'+id,num+title(name,depth(id)+last),status+(here?marker:locked||gated?padlock:arrow),disabled,here?'here':gated?'gated':'')
   if(gated){
    const fight=canFight?btn('challenge',marker+missing.boss,'Fight <kbd>'+keyTitle('B')+'</kbd>'+arrow,false,'fight'):''
    html+='<div class="liftNeeds"><strong role="alert">Required for level '+number(id)+'</strong>'
     +(fight||(missing.boss?need(marker,missing.boss,'Level '+number(s.deepest)):''))
     +(missing.tool?need(pick,'Buy '+missing.tool,'Outfitter'):'')
     +(missing.pack?need(sack,'Buy '+missing.pack,'Outfitter'):'')
     +(s.coins<price?need(coin,'Earn '+money(price-s.coins)+' more','Ore Exchange'):'')+'</div>'
   }
  }
  html+='</div>'
  if(!canFight)html+=challenge()
 }else if(name==='challenge'){
  html=heading(enemy.name,'Level '+number(zone)+' · Guardian')
   +row(fist+gloves[s.glove].name,gloves[s.glove].damage+' per hit · '+gloves[s.glove].rate+' shots/s')
   +row(shield+armors[s.armor].name,armors[s.armor].guard+'% defense')
   +'<p>'+enemy.hint+'</p><p>Press <kbd>'+keyTitle('2')+'</kbd> for the gauntlet. Aim and hold LMB to fire. '+instructions('Dodge with WASD and jump with Space.')+'</p>'
   +'<p>'+(cleared(s)?'Practice fight · No extra rewards.':zone===4?'First victory · 3 geodes':'Win to clear the seal on level '+number(zone+1)+'.')+' You keep all your gear and ore.</p>'
   +btn('start','Enter arena','Free'+arrow,false,'primary')
 }else if(name==='confirm'){
  const fare=destination<=s.deepest?0:liftPrices[destination]
  html=heading('Travel to level '+number(destination)+'?','Mine lift')+row('From','Level '+number(zone)+' · '+zones[zone].name)+row('To','Level '+number(destination)+' · '+zones[destination].name)
  html+='<p>'+(fare?'Pay '+money(fare)+' once. Future trips are free.':'This trip is free. Your progress travels with you.')+'</p>'
  html+=btn('ride','Confirm trip',(fare?money(fare):'Free')+arrow,false,'primary')+btn('back','Go back','<kbd>Esc</kbd>')
 }else if(name==='shop'){
  html=heading('Outfitter')+funds()
  for(const [kind,symbol,items] of [['tool',pick,tools],['pack',sack,packs],['glove',fist,gloves],['armor',shield,armors]]){
   const x=next(s,kind),now=items[s[kind]],stat=a=>kind==='tool'?'Power '+a.power:kind==='glove'?a.damage+' dmg · '+a.rate+' shots/s':kind==='armor'?a.guard+'% defense':a.capacity+' slots'
   const sale=tradeIn(s,kind),canBuy=x&&x.id<=maxTier(s,kind)
   const label=sale?.excess?'Unload '+sale.excess+' ore':sale?'SELL':'Base'
   const sell=btn('sell-'+kind+'-'+now.id,label,sale&&!sale.excess?'+'+money(sale.price):'',!sale||!!sale.excess,'trade')
   html+='<div class="gearLine"><div class="gearName">'+symbol+title(now.name,stat(now))+'</div>'+sell+
    (canBuy?btn(kind,'Upgrade to '+x.name,money(x.cost)+(x.cost>s.coins?padlock:arrow),x.cost>s.coins,'upgrade'):'')+'</div>'
  }
  html+='<p>Sell returns one upgrade at its purchase price. Previous gear equips automatically.</p>'
 }else if(name==='orders'){
  html=heading('Contracts')+funds()
  orders(s).forEach(({id,count,payout,ready,tracked},i)=>{
   html+=btn('order'+i,stone(minerals[id])+title(minerals[id].name,s.ore[id]+' / '+count+' in pack'),(ready?'Deliver +':tracked?'Untrack · ':'Track · ')+money(payout)+(tracked?marker:arrow),false,ready?'primary':tracked?'tracked':'')
  })
  html+='<p>Track one order per level. Deliver here before selling.</p>'
  if(message.startsWith('Field guide complete'))html+='<p class="success">'+message+'</p>'
 }else if(name==='pack'){
  const page=(book+1)%(s.deepest+1)
  html=heading('Field pack','Level '+number(book)+'  ·  '+zones[book].name)
  html+=row(pick+tools[s.tool].name,sack+packs[s.pack].name)+row(fist+gloves[s.glove].name,shield+armors[s.armor].name)+row('All levels',loadCount(s)+' / '+packs[s.pack].capacity+' slots')
  html+='<div class="grid">'+minerals.slice(book*8,book*8+8).map(m=>{
   const found=s.discovered[m.id]
   return '<div class="sample '+(!found?'unknown':'')+'">'+(found?stone(m):marker)+(found?m.name:'Unknown')+'<span>'+'× '+s.ore[m.id]+'</span></div>'
  }).join('')+'</div>'
  html+=row('Balance  '+money(s.coins),'Ore value  '+money(offer(s)))
  if(s.geodes)html+=btn('redeem',marker+'Cash in '+s.geodes+(s.geodes===1?' geode':' geodes'),'+'+money(s.geodes*geodeValue),false,'primary')
  else if(message.startsWith('Geodes exchanged'))html+='<p class="success">'+message+'</p>'
  if(s.deepest)html+=btn('nextPack','Level '+number(page)+' · '+zones[page].name,arrow)
 }else if(name==='keys'){
  return heading('Controls')+'<div class="grid controls">'+controls.map(([label,key])=>row(label,'<kbd>'+keyTitle(key)+'</kbd>')).join('')+'</div><footer>'+btn('backPause','Back','<kbd>Esc</kbd>')+'</footer>'
 }else{
  const tune=glyph('M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10M6 4h4v4H6zM14 10h4v4h-4zM8 16h4v4H8z')
  return heading('Paused',(tour?'Preview':'Level '+number(zone))+'  ·  '+zones[zone].name)+
   btn('close',glyph('M6 4l13 8L6 20z')+'Resume','<kbd>Esc</kbd>')+
   btn('settings',tune+'Settings',arrow)+
   '<div class="quick">'+btn('keys','Controls',arrow)+btn('music','Music','<kbd>'+keyTitle('M')+'</kbd> '+(music?'On':'Off'))+'</div>'+
   (battle?btn('retreat','Leave arena','Keep progress'):challenge()+btn('pack','Field pack','<kbd>'+keyTitle('Tab')+'</kbd>'+arrow))+
   '<footer>'+btn('home','Main menu',arrow)+(tour?'':btn('reset','Reset progress',arrow,false,'resetLink'))+'</footer>'
 }
 if(name==='confirm')return html
 return html+'<footer>'+btn('close','Resume','<kbd>Esc</kbd>')+'</footer>'
}
