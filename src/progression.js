// Catalogue and inventory logic are independent of the renderer.
export const zones = [
  ['Sunset Quarry',0,1],['Flooded Mine',120,2],['Crystal Caverns',300,3],
  ['Glacial Hollow',500,4],['Lava Tubes',800,5]
].map(([name,depth,minPower],id)=>({id,name,depth,minPower}))

// Each row defines colour, hardness and value for one unit of clean ore.
const strata = [
 [
  ['Coal',0x424452,1,5],['Malachite',0x3bc994,1,9],['Cassiterite',0xbb8356,2,16],
  ['Pyrite',0xe0ae54,1,11],['Jasper',0xc75438,2,20],['Agate',0xf59f86,2,26],
  ['Feldspar',0xf1baa5,1,7],['Fossil Limestone',0xf1dbb8,2,35]
 ],
 [
  ['Hematite',0x746d80,2,19],['Galena',0x9799b6,2,25],['Native Silver',0xe7f5ff,3,61],
  ['Sphalerite',0xa35926,2,30],['Chalcopyrite',0xe2be5e,3,41],['Calcite',0xa9e7e0,2,22],
  ['Rhodochrosite',0xf38295,3,78],['Baryte',0x96b8db,3,48]
 ],
 [
  ['Rock Crystal',0x98e3ff,3,46],['Amethyst',0x9e55ff,3,59],['Fluorite',0x4ae8cb,3,70],
  ['Celestine',0x7aabff,4,108],['Citrine',0xffb839,3,68],['Selenite',0xefe6ff,3,54],
  ['Opal',0xffd7fb,4,210],['Azurite',0x526afd,4,146]
 ],
 [
  ['Native Platinum',0xd2d8ee,4,115],['Sapphire',0x3757fb,5,293],['Topaz',0xe5c17d,4,152],
  ['Aquamarine',0x57d6ff,4,141],['Moonstone',0xe4eeff,4,199],['Kyanite',0x2864b9,4,132],
  ['Labradorite',0x4bafbe,5,237],['Tanzanite',0x8266ff,5,419]
 ],
 [
  ['Native Gold',0xf7bb48,5,280],['Ruby',0xf02d52,5,410],['Diamond',0xedfcff,6,1140],
  ['Obsidian',0x453551,5,250],['Peridot',0xb4d247,5,352],['Garnet',0xad152a,6,501],
  ['Sulfur',0xffe064,5,225],['Emerald',0x36eb97,6,850]
 ]
]
export const minerals=strata.flatMap((row,zone)=>row.map(([name,color,hardness,price],index)=>{
 const rarity=price>=Math.max(...row.map(o=>o[3]))*.75?3:hardness>zone+1?2:price>row[0][3]*1.25?1:0
 return {id:zone*8+index,zone,name,color,hardness,price,rarity}
}))
export const tools=[
 ['Pickaxe',1,0],['Steel Pickaxe',2,82],['Heavy Pickaxe',3,179],
 ['Jackhammer',3,600],['Hydraulic Drill',4,2000],['Thermal Drill',5,8000],['Diamond Drill',6,27000]
].map(([name,power,cost],id)=>({id,name,power,cost}))
export const packs=[
 ['Sack',14,0],['Canvas Pack',18,124],['Frame Pack',27,320],
 ['Expedition Pack',38,1200],['Utility Harness',51,5400],['Hauler Pack',68,18500]
].map(([name,capacity,cost],id)=>({id,name,capacity,cost}))
export const gloves=[
 ['Quartz',0,2.5,10,0x7af6ff],['Amber',52,4,10.5,0xffbd53],
 ['Tidal',210,6.7,11,0x26ffcc],['Prism',820,10.33,12,0xd78bff],
 ['Glacial',3500,14.9,13,0x72caff],['Solar',12000,21.8,14,0xff7046]
].map(([name,cost,damage,rate,color],id)=>({id,name:name+' Gauntlet',cost,damage,rate,color}))
export const armors=[
 ['Work Coat',0,0],['Hide Vest',45,12],['Copper Mail',180,23],
 ['Crystal Weave',700,33],['Frostguard',2700,42],['Basalt Plate',11000,50]
].map(([name,cost,guard],id)=>({id,name,cost,guard}))
export const bosses=[
 ['The Burrow King',490,22,'Break the swarm, then dodge the charge.'],
 ['Tidemaw',960,26,'Sidestep the geysers and the closing claws.'],
 ['The Violet Oracle',1760,30,'Shatter the orbiting wards. Avoid the falling stars.'],
 ['The Pale Colossus',2850,37,'Jump over the frost wave. Move away from its fists.'],
 ['The Heartkeeper',4350,43,'Dodge the lava vents and leap over the fire rings.']
].map(([name,hp,damage,hint],id)=>({id,name,hp,damage,hint}))
export const cleared=(s,id=s.zone)=>!!(s.wins&(1<<id))
export function win(s){
 if(cleared(s))return false
 s.wins|=1<<s.zone
 if(s.zone===4)s.geodes+=3
 return true
}
export function liftNeeds(s){
 const z=s.deepest,missing={}
 if(z>=zones.length-1)return missing
 if(s.tool<maxTier(s,'tool'))missing.tool=tools[maxTier(s,'tool')].name
 if(s.pack<maxTier(s,'pack'))missing.pack=packs[maxTier(s,'pack')].name
 if(!cleared(s,z))missing.boss='Defeat '+bosses[z].name
 return missing
}
export const requirements=s=>Object.values(liftNeeds(s))
export const maxTier=(s,kind)=>s.deepest+(kind==='tool'?2:1)
export const liftPrices=[0,156,830,4400,14200]
export const saveKey='deepvein.profile.v1'
const gear={tool:tools,pack:packs,glove:gloves,armor:armors}
const originalCosts={tool:[0,82,179,840,2800,10500,32000],pack:[0,124,440,1700,7200,22000],glove:[0,52,290,1150,4600,14500],armor:[0,45,255,980,3600,13000]}
const receipt=(kind,id)=>'paid_'+kind+'_'+id
const receipts=Object.entries(gear).flatMap(([kind,list])=>list.slice(1).map(item=>receipt(kind,item.id)))
const extraFields=zones.slice(2).flatMap(({id})=>[0,1,2,"pin"].map(i=>"contract"+id+i))
export const createProfile=()=>({
 ...Object.fromEntries([...extraFields,...receipts].map(key=>[key,0])),version:1,coins:0,earned:0,sales:0,tool:0,pack:0,glove:0,armor:0,wins:0,deepest:0,zone:0,
 ore:Array(40).fill(0),discovered:Array(40).fill(false),mined:0,
 geodes:0,lastGeode:0,legacyRates:0,ordersA:0,ordersB:0,ordersC:0,guide:0,tracked:0,trackedMine:0,mineA:0,mineB:0,mineC:0
})
export const loadCount=s=>s.ore.reduce((a,b)=>a+b,0)
export function restore(data,invalid=undefined){
 let x
 try{x=JSON.parse(data)}catch{return invalid===undefined?createProfile():invalid}
 const fresh=createProfile()
 if(x?.version===1){
  for(const k of [...orderKeys,...mineKeys,...extraFields,'tracked','trackedMine'])x[k]??=0
  // Early saves have no receipts. Use the price list for that save format.
  for(const [kind,list] of Object.entries(gear)){
   for(const item of list.slice(1)){
    const key=receipt(kind,item.id)
    x[key]??=item.id<=x[kind]?(x.legacyRates==null?originalCosts[kind][item.id]:item.cost):0
   }
  }
  // Preserve rates already earned in existing saves when the archive was retired.
  if(x.legacyRates==null&&Array.isArray(x.discovered)&&x.discovered.length===40)
   x.legacyRates=zones.reduce((bits,{id})=>bits|(Number(x.discovered.slice(8*id,8*id+8).every(Boolean))<<id),0)
  x.guide??=0
  x.glove??=0;x.armor??=0;x.wins??=0
 }
 const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<1e12
 if(x?.version!==1||Object.keys(fresh).some(k=>!['ore','discovered'].includes(k)&&!integer(x[k]))||
   !gloves[x.glove]||!armors[x.armor]||x.wins>31||x.legacyRates>31||!tools[x.tool]||!packs[x.pack]||!zones[x.deepest]||x.zone>x.deepest||
   !Array.isArray(x.ore)||x.ore.length!==40||!x.ore.every(integer)||
   !Array.isArray(x.discovered)||x.discovered.length!==40||!x.discovered.every(d=>typeof d==='boolean')||
   loadCount(x)>packs[x.pack].capacity||x.lastGeode>x.mined)return invalid===undefined?fresh:invalid
 return Object.fromEntries(Object.keys(fresh).map(k=>[k,x[k]]))
}
export function inspect(s,id){
 const m=minerals[id]
 if(!m||m.zone!==s.zone)return {error:'Out of reach'}
 if(loadCount(s)>=packs[s.pack].capacity)return {error:'Pack full  ·  Sell at the station'}
 const delta=tools[s.tool].power-m.hardness
 if(delta<0){
  const required=tools.find(t=>t.power>=m.hardness)
  return {error:'Requires '+required.name,required}
 }
 return {hits:Math.max(3,4+(m.rarity>0)+(m.rarity>1)-delta-(s.tool>=3?1:0))}
}
export function harvest(s,id,roll=Math.random){
 const test=inspect(s,id)
 if(test.error)return test
 const m=minerals[id],first=!s.discovered[id]
 const yieldPerRock=[1,2,3,4,5][m.zone]
 const quantity=Math.min(packs[s.pack].capacity-loadCount(s),yieldPerRock)
 s.ore[id]+=quantity
 s.discovered[id]=true
 s.mined++
 const drought=s.mined-s.lastGeode
 const geode=s.lastGeode===0?s.mined>=24:drought>=20||(drought>8&&roll()<.06)
 if(geode){s.geodes++;s.lastGeode=s.mined}
 return {id,first,quantity,geode}
}
export const geodeValue=25
export function redeemGeodes(s){
 const value=s.geodes*geodeValue
 if(!value)return 0
 s.geodes=0;s.coins+=value;s.earned+=value
 return value
}
export const priceFor=(s,id)=>Math.round(minerals[id].price*((s.legacyRates&(1<<minerals[id].zone))?1.12:1))
export const offer=s=>s.ore.reduce((acc,n,id)=>acc+n*priceFor(s,id),0)
export function sell(s){
 const value=offer(s)
 if(!value)return 0
 s.coins+=value;s.earned+=value;s.ore.fill(0);s.sales++
 return value
}
export function next(s,kind){
 if(kind==='glove')return gloves[s.glove+1]
 if(kind==='armor')return armors[s.armor+1]
 if(kind==='tool')return tools[s.tool+1]
 if(kind==='pack')return packs[s.pack+1]
 if(kind==='lift'&&zones[s.deepest+1])return {...zones[s.deepest+1],cost:liftPrices[s.deepest+1]}
}
export function buy(s,kind){
 const item=next(s,kind)
 if(!item||item.cost>s.coins)return false
 if(kind==='lift'?requirements(s).length:item.id>maxTier(s,kind))return false
 s.coins-=item.cost
 if(kind==='lift')s.deepest=item.id
 else {s[kind]=item.id;s[receipt(kind,item.id)]=item.cost}
 return true
}
export function tradeIn(s,kind){
 if(!Object.hasOwn(gear,kind)||!s[kind])return null
 const tier=s[kind],previous=gear[kind][tier-1]
 const excess=kind==='pack'?Math.max(0,loadCount(s)-previous.capacity):0
 const price=s[receipt(kind,tier)]||gear[kind][tier].cost
 return {tier,previous,price,excess}
}
export function sellUpgrade(s,kind,tier){
 const sale=tradeIn(s,kind)
 if(!sale||sale.excess||tier!==sale.tier)return false
 s.coins+=sale.price
 s[receipt(kind,tier)]=0
 s[kind]=sale.previous.id
 return true
}
export function travel(s,id){
 if(!Number.isInteger(id)||!zones[id]||id>s.deepest)return false
 s.zone=id;return true
}
export const plan=[
 'tool','pack','tool','lift',
 'pack','tool','lift',
 'pack','tool','lift',
 'pack','tool','lift',
 'pack','tool'
]
export function goal(s){
 const counts={tool:0,pack:0,lift:0}
 for(const kind of plan){
  if(++counts[kind]>(kind==='lift'?s.deepest:s[kind]))return {kind,...next(s,kind)}
 }
 return null
}

// Each customer rotates through their own supply list. Taking a contract
// spends exactly its ore, so a later sale cannot count the same pieces.
const orderKeys=['ordersA','ordersB','ordersC']
const mineKeys=['mineA','mineB','mineC']
const requests=[[[0,3],[6,2],[0,4]],[[1,2],[3,3],[1,3]],[[3,2],[2,2],[5,1],[4,2],[7,1]]]
const mineRequests=[[[13,2],[8,4],[13,6]],[[9,4],[11,4],[8,6]],[[12,2],[10,4],[14,2],[15,4]]]
const keys=s=>s.zone>=2?[0,1,2].map(i=>"contract"+s.zone+i):s.zone===1?mineKeys:orderKeys
const pin=s=>s.zone>=2?"contract"+s.zone+"pin":s.zone===1?'trackedMine':'tracked'
export function track(s,i){
 if(!Number.isInteger(i)||i<0||i>2)return false
 s[pin(s)]=s[pin(s)]===i+1?0:i+1
 return true
}
export function orders(s){
 const listForLevel=s.zone<2?(s.zone===1?mineRequests:requests):
  [[0,4,1],[3,2,5],[6,7,0]].map((row,i)=>row.map(n=>[s.zone*8+n,(i===1?2:1)*(s.zone+1)]))
 return listForLevel.map((list,i)=>{
  const index=s[keys(s)[i]]
  const [id,count]=list[index%list.length]
  return {id,count,tracked:s[pin(s)]===i+1,payout:Math.ceil(minerals[id].price*count*1.55),ready:s.ore[id]>=count}
 })
}
export function deliver(s,slot){
 if(!Number.isInteger(slot))return false
 const order=orders(s)[slot]
 if(!order?.ready)return false
 s.ore[order.id]-=order.count
 s.coins+=order.payout;s.earned+=order.payout
 s[keys(s)[slot]]++
 if(order.tracked)s[pin(s)]=0
 return order
}
