import {inspect,minerals} from './progression.js'

// A short survey through the headlamp. Projection deliberately ignores depth.
// Use a shared pool so holding a key or rescanning cannot add more DOM nodes.
export function survey(hud,profile){
 const layer=document.createElement('div')
 layer.className='survey'
 hud.append(layer)
 const markers=Array.from({length:42},()=>{
  const e=document.createElement('div')
  e.className='signal';e.hidden=true;layer.append(e)
  return e
 })
 let start=null,until=-1,time=0,last=-1
 function trigger(p){
  if(time<until)return false
  start=p.clone();last=-1;until=time+8
  return true
 }
 function step(dt,p,camera,nodes){
  time+=dt
  if(!start)return
  const age=time-until+8
  if(age>3.7){reset();return}
  if(time-last<.025)return
  last=time
  layer.style.opacity=Math.min(1,age*7,(3.7-age)*2.1)
  const head=p.clone(),feet=p.clone()
  head.y+=1.94
  head.project(camera);feet.project(camera)
  const left=(1+Math.min(head.x,feet.x))*innerWidth/2
  const right=(1+Math.max(head.x,feet.x))*innerWidth/2
  const top=(1-head.y)*innerHeight/2,bottom=(1-feet.y)*innerHeight/2
  const margin=Math.max(39,(bottom-top)*.24)
  const candidates=[]
  for(const n of nodes){
   if(n.rest>0)continue
   const d=n.position.distanceTo(start)
   if(d>Math.min(15.5,age*17))continue
   const v=n.position.clone();v.y+=1.34;v.project(camera)
   if(Math.abs(v.x)>.93||Math.abs(v.y)>.79||v.z>1||v.z< -1)continue
   const m=minerals[n.id]
   candidates.push({x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2,d,m})
  }
  candidates.sort((a,b)=>a.d-b.d)
  const boxes=[]
  let index=0
  for(const {x,y,d,m} of candidates){
   const beside=x<left-margin||x>right+margin||y<top-18||y>bottom+45
   if(!beside)continue
   const el=markers[index++]
   const ok=!inspect(profile,m.id).error
   const label=boxes.length<4&&x>102&&x<innerWidth-102&&y>innerHeight*.16&&
    (x<left-margin-75||x>right+margin+75||y<top-18||y>bottom+55)&&
    !boxes.some(([x2,y2])=>Math.abs(x2-x)<165&&Math.abs(y2-y)<51)
   if(label)boxes.push([x,y])
   const title=label?m.name:''
   if(el.textContent!==title)el.textContent=title
   el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)'
   el.style.color=ok?(m.rarity>=2?'#ffe28e':'#a3fff2'):'#d1c6c2'
   el.hidden=false
  }
  for(let i=index;i<markers.length;i++)markers[i].hidden=true
 }
 function reset(){start=null;layer.style.opacity=0}
 return {trigger,step,reset,remaining:()=>Math.ceil(until-time)}
}
