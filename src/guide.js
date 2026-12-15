import * as T from 'three/webgpu'
import {instructions,shown} from './preferences.js'
import {cleared,bosses,inspect,orders,minerals,loadCount,packs,offer} from './progression.js'

export const visited={shop:1,orders:2,scan:4,rock:8,done:16,skip:32}
export function stationPoint(s){
 const offset=s.kind==='lift'?0:s.kind==='orders'?.57:.69
 return {x:s.x,z:s.z+offset*(s.side||1)}
}
export function inReach(s,p){
 if(s.kind==='lift')return Math.abs(p.x-s.x)<1.24&&Math.abs(p.z-s.z)<.62
 return Math.abs(p.x-s.x)<(s.kind==='orders'?1.43:2.08)&&
  (p.z-s.z)*(s.side||1)>=-.86&&(p.z-s.z)*(s.side||1)<2.45
}

// Store milestones, not a sequence of mandatory steps. Buying gear or
// finishing a delivery out of order must never strand the player.
export function objective(s){
 const count=loadCount(s),full=count>=packs[s.pack].capacity
 const pin=orders(s).find(o=>o.tracked)
 const goal=(kind,title,detail,id)=>({kind,title,detail,id})
 const sell=goal('sell','Ore Exchange','Press E to sell your pack for $'+offer(s)+'.')
 if(s.guide&visited.skip)return null
 if(pin){
  const m=minerals[pin.id],title=m.name+'   '+Math.min(pin.count,s.ore[pin.id])+' / '+pin.count
  if(pin.ready)return goal('orders',title,'Return to Contracts and deliver for $'+pin.payout+'.')
  if(full)return sell
  if(!inspect(s,pin.id).error)return goal('ore',title,'Hold left mouse to mine the marked seam.',pin.id)
  return goal('shop',title,inspect(s,pin.id).error+'   ·   Outfitter')
 }
 if(s.zone>=2||s.guide&(visited.skip|visited.done))return null
 if(full)return sell
 if(s.zone===1){
  if(!(s.guide&visited.scan))return goal('ore','Level 02 · Flooded Mine','Press Q to reveal ore through rock. Each seam yields two pieces.',13)
  if(!(s.guide&visited.rock))return goal('ore','Your first deep seam','Face the marked seam and hold left mouse.')
  return goal('orders','Local contracts','Press E at this board. Each floor has its own orders.')
 }
 if(s.deepest)return goal('lift','Back underground','Take the lift to finish your field guide.')
 if(!s.sales&&!count)return goal('ore','Mine malachite','Follow the arrows with WASD. Face the ore and hold left mouse.',1)
 if(!s.sales)return sell
 if(!(s.guide&visited.shop))return goal('shop','Visit the Outfitter','Press E to browse stronger picks and bigger packs.')
 if(!(s.guide&visited.orders))return goal('orders','Find a contract','Press E and pick an order to track. Deliver it here before selling.')
 if(!s.tool&&s.coins>=82)return goal('shop','Upgrade your pick','Press E and buy the Steel Pickaxe for $82.')
 if(s.tool&&!s.pack&&s.coins>=124)return goal('shop','Expand your pack','Buy the Canvas Pack for $124.')
 if(s.pack&&s.tool<2&&s.coins>=179)return goal('shop','Upgrade your pick','Buy the Heavy Pickaxe for $179.')
 if(s.tool>=2&&s.pack&&!cleared(s))return goal('lift','Defeat '+bosses[0].name,'Press B to challenge the guardian. Upgrade armor and gauntlet at the Outfitter.')
 if(s.tool>=2&&s.pack&&s.coins>=156)return goal('lift','Descend to level 02','Press E at NEXT LEVEL to unlock Flooded Mine for $156.')
 const cost=!s.tool?82:!s.pack?124:s.tool<2?179:156
 if(count&&s.coins+offer(s)>=cost)return sell
 return goal('ore','Save $'+cost+' for '+(!s.tool?'a Steel Pickaxe':!s.pack?'a Canvas Pack':s.tool<2?'a Heavy Pickaxe':'the lift'),'Mine and sell ore or deliver contracts for extra cash.')
}

// Project the paint onto the uneven ground, including shallow water.
export function trail({hud,scene,camp,ground,profile:s,solids}){
 const card=document.createElement('div')
 card.className='fieldguide';hud.querySelector('aside').append(card)
 const group=new T.Group();scene.add(group)
 function paint(color,opacity){
  const geo=new T.BufferGeometry()
  const attr=new T.BufferAttribute(new Float32Array(3*5000),3)
  geo.setAttribute('position',attr);geo.setDrawRange(0,0)
  const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,opacity,toneMapped:false})
  const obj=new T.Mesh(geo,mat);obj.frustumCulled=false;group.add(obj)
  let i=0
  return {mat,point(x,z){attr.setXYZ(i++,x,Math.max(0,ground(x,z))+.046,z)},
   finish(){geo.setDrawRange(0,i);attr.needsUpdate=true;i=0}}
 }
 const circles=paint(0xffedc3,.34),route=paint(0xffda81,.93)
 function ring(buffer,{x,z},r,w){
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32,b=(i+1)*Math.PI/32
   for(const [angle,size] of [[a,r],[b,r],[b,r-w],[a,r],[b,r-w],[a,r-w]])
    buffer.point(x+Math.cos(angle)*size,z+Math.sin(angle)*size)
  }
 }
 for(const station of camp.stations)ring(circles,stationPoint(station),station.kind==='lift'?.58:.82,.034)
 circles.finish()
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function arrows(p,q){
  const d=dist(p,q)
  if(d<1.7)return
  // March along the line, leaving gaps over obstacles instead of painting the props.
  const u=(q.x-p.x)/d,v=(q.z-p.z)/d
  for(let t=d-1.52;t>.48;t-=1.17){
   // Bend the near end around the miner so the character never hides the whole trail.
   const bend=Math.min(1.12,d*.154)*Math.sin(Math.PI*t/d)
   const x=p.x+u*t-v*bend,z=p.z+v*t+u*bend
   if(solids.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+.24)**2))continue
   if(camp.rects.some(([a,b,w,h])=>Math.abs(x-a)<w+.22&&Math.abs(z-b)<h+.22))continue
   for(const sign of [-1,1])
    for(const [l,r] of [[.29,0],[-.03,.34],[-.21,.34],[.29,0],[-.21,.34],[.093,0]])
     route.point(x+u*l-v*r*sign,z+v*l+u*r*sign)
  }
 }
 let elapsed=0,last=-1,old='',node=null
 function step(dt,p,nodes,hide){
  group.visible=!hide
  if(hide)return null
  elapsed+=dt
  route.mat.opacity=.82+.13*Math.sin(elapsed*3)
  if(elapsed<last+.13)return dest
  last=elapsed
  const g=objective(s)
  let text=''
  dest=null
  if(g){
   if(g.kind==='ore'){
    const usable=n=>n&&n.rest<=0&&!inspect(s,n.id).error
    const matches=n=>usable(n)&&(g.id===undefined||n.id===g.id)
    if(!matches(node)){
     const near=nodes.filter(usable).sort((a,b)=>dist(p,a.position)-dist(p,b.position))
     node=near.find(matches)??(orders(s).some(o=>o.tracked)?null:near[0])
    }
    dest=node?.position
   }else{
    node=null
    const station=camp.stations.find(o=>o.kind===g.kind)
    if(station)dest={...stationPoint(station),kind:station.kind}
   }
   const caption=node&&g.id!==node.id?'   ·   '+minerals[node.id].name:''
   text='<h2>'+(orders(s).some(o=>o.tracked)?'Contract · ':'')+g.title+' <kbd title="Toggle guide">'+shown('KeyH')+'</kbd></h2><div>'+instructions(g.detail)+caption+'</div>'
   if(dest){
    ring(route,dest,node?1.17:.78,.051)
    arrows(p,dest)
   }
  }
  if(old!==text)card.innerHTML=old=text
  route.finish()
  return dest
 }
 let dest=null
 return {step}
}
