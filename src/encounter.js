import {bosses,gloves,armors} from './progression.js'

const {sin,cos,PI,hypot}=Math
export const courtRadius=13,homeZ=-3.8
const walkRadius=courtRadius-.65
// The entire disk is playable. Clamp only at the outer edge.
export function courtPoint(x,z){
 const k=Math.min(1,walkRadius/(hypot(x,z)||1))
 return [x*k,z*k]
}
export function toRim(x,z,angle){
 const dot=x*sin(angle)+z*cos(angle)
 return Math.sqrt(Math.max(0,dot*dot+courtRadius**2-x*x-z*z))-dot
}
// Keep the fractional time between frames while held, never bank shots while idle.
export function trigger(){
 let wait=0,held=false
 return (dt,down,rate)=>{
  wait-=dt
  if(!down){held=false;wait=Math.max(0,wait);return false}
  if(wait>1e-7){held=true;return false}
  wait=1/rate+(held?Math.max(-dt,wait):0)
  held=true
  return true
 }
}
export function encounter(s){
 const ready=trigger()
 const zone=s.zone,spec=bosses[zone]
 const core={x:0,z:-3.7,y:2.35,hp:spec.hp,max:spec.hp}
 const a={core,adds:[],marks:[],life:100,time:0,attack:0,flash:0,hurt:0,cast:0,action:'',state:'live',shield:false}
 let attackAt=1.19,ward=0,dash=null,lastX,lastZ,vx=0,vz=0
 function mark(x,z,r,delay,kind='pool',angle=0){
  if(kind==='pool'&&hypot(x,z)>walkRadius+.15)return
  a.marks.push({x,z,r,delay,kind,angle,t:0,hit:false})
 }
 function spawn(count,shield){
  for(let i=0;i<count;i++){
   const angle=2*PI*i/count
   const hp=shield?48:21
   a.adds.push({x:core.x+2.6*cos(angle),z:core.z+1.8+sin(angle),y:shield?2:.66,hp,max:hp,angle,shield})
  }
  a.shield=shield
 }
 function plan(p){
  const k=a.attack++,low=core.hp<core.max*.5
  // Aim once at the start of the wind-up. A change of direction always works.
  const lead=k===0?.35:k%3===2?.32:.74
  let [tx,tz]=courtPoint(p.x+vx*lead,p.z+vz*lead)
  // Occasionally cut across a long circular sprint, without tracking after the tell.
  const radius=hypot(p.x,p.z)
  if(k===1&&radius>5&&hypot(vx,vz)>4&&Math.abs(p.x*vx+p.z*vz)<radius*1.85){
   const turn=(p.x*vz-p.z*vx)/(radius*radius)
   tx=p.x*cos(turn)-p.z*sin(turn)
   tz=p.z*cos(turn)+p.x*sin(turn)
  }
  attackAt=a.time+([2.64,2.31,2.17,2.25,2.09][zone])*(low?.86:1)
  const rain=(n,r)=>{
   mark(p.x,p.z,r,1.02)
   const run=hypot(tx-p.x,tz-p.z)
   if(run>r*1.26)mark(tx,tz,r,.98)
   if(low&&run>r*1.26){
    const [x,z]=courtPoint(p.x-vx*.54,p.z-vz*.54)
    mark(x,z,r*.84,1.52)
   }
   for(let i=0;i<n;i++){
    const angle=i*PI*2/n+k*1.4
    mark(p.x+cos(angle)*3.95,p.z+sin(angle)*3.95,r,1.31+.07*i)
   }
  }
  const line=(angle=0,width=1.52)=>mark(core.x,core.z,width,1.05,'lane',Math.atan2(tx-core.x,tz-core.z)+angle)
  if(zone===0){
   if(k%3===0){
    a.action='Swarm · Aim at the brood'
    if(!a.adds.length)spawn(3,false)
    if(low)mark(tx,tz,1.68,1.17)
   }else{
    a.action='Charge · Step aside'
    line(0,1.9)
   }
  }else if(zone===1){
   if(k%2===0){a.action='Riptide · Leave the circles';rain(3,1.94)}
   else{a.action='Pincers · Dodge sideways';line(.145,1.78);line(-.145,1.78)}
  }else if(zone===2){
   if(k%5===0&&!a.adds.length){spawn(3,true);a.action='Crystal veil · Break the wards'}
   else {a.action='Starfall · Keep moving';rain(3,1.63)}
  }else if(zone===3){
   if(k%2===0){
    a.action='Frost wave · Jump over the ring'
    mark(core.x,core.z,0,.87,'wave')
    if(low)mark(tx,tz,1.88,1.14)
   }else{a.action='Icefall · Dodge the fists';rain(2,2.46)}
  }else{
   if(k%3===0){a.action='Eruption · Jump the rings';mark(core.x,core.z,0,.64,'wave');mark(core.x,core.z,0,1.87,'wave')}
   if(k%3===1){a.action='Magma · Move off the vents';rain(3,1.84)}
   if(k%3===2){a.action='Sunfire · Dodge between rays';line();line(-.72);line(.72)}
  }
 }
 function step(dt,p,air,fire,event){
  if(a.state!=='live')return
  a.time+=dt
  const t=a.time,g=gloves[s.glove]
  a.confirm=Math.max(0,(a.confirm||0)-dt);a.cast=Math.max(0,a.cast-dt);a.flash=Math.max(0,a.flash-dt);a.hurt=Math.max(0,a.hurt-dt)
  const hurt=mult=>{
   if(t<ward)return
   const before=a.life
   a.life=Math.max(0,a.life-Math.round(spec.damage*mult*(1-armors[s.armor].guard/100)))
   a.loss=before-a.life;a.hurt=.61;ward=t+.72;event('hurt',p)
  }
  core.x=sin(t*.86)*(zone===2?2.9:1.19)
  core.z=homeZ+sin(t*1.35)*.43
  if(dash){
   const f=(t-dash.start)/.95
   if(f>=1)dash=null
   else{
    const reach=Math.sin(f*PI)**2*dash.reach
    const blend=f*f*(3-2*f)
    core.x=dash.x+(core.x-dash.x)*blend+sin(dash.angle)*reach
    core.z=dash.z+(core.z-dash.z)*blend+cos(dash.angle)*reach
   }
  }
  core.y=[3.32,1.85,2.82,2.45,2.85][zone]+.13*sin(t*2.9)
  if(lastX!==undefined&&dt>0){
   const w=1-Math.exp(-dt*9)
   vx+=((p.x-lastX)/dt-vx)*w;vz+=((p.z-lastZ)/dt-vz)*w
  }
  lastX=p.x;lastZ=p.z
  if(t>=attackAt){plan(p);event('warn',core)}
  for(const o of a.adds){
   if(o.shield){
    o.x=core.x+cos(t*1.05+o.angle)*2.95;o.z=core.z+sin(t*1.05+o.angle)*1.7
    o.y=2.5+sin(t*1.05+o.angle)*1.21
   }else{
    const d=hypot(p.x-o.x,p.z-o.z)
    if(d<.89){hurt(.63);o.hp=0}
    else{
     const chase=3.22+.84*Math.sin(t*4+o.angle)
     o.x+=(p.x-o.x)*chase*dt/d;o.z+=(p.z-o.z)*chase*dt/d
    }
   }
  }
  for(const m of a.marks){
   m.t+=dt
   const age=m.t-m.delay,x=p.x-m.x,z=p.z-m.z
   if(age<0)continue
   if(!m.triggered){
    event('blast',m);m.triggered=true
    if(zone===0&&m.kind==='lane')dash={...m,start:t,reach:Math.min(11,toRim(m.x,m.z,m.angle)-2.3)}
   }
   if(m.kind==='wave'){
    m.r=age*8.3
    if(!m.hit&&Math.abs(hypot(x,z)-m.r)<.57&&air<.44){hurt(1);m.hit=true}
   }else if(!m.hit){
    m.hit=true
    if(m.kind==='lane'?Math.abs(x*cos(m.angle)-z*sin(m.angle))<m.r&&x*sin(m.angle)+z*cos(m.angle)>-.6:hypot(x,z)<m.r)hurt(1)
   }
  }
  a.marks=a.marks.filter(m=>m.t<m.delay+(m.kind==='wave'?(courtRadius+hypot(m.x,m.z))/8.3+.15:.48))
  if(a.life<=0){a.state='lost';return}
  if(ready(dt,fire&&t>.42,g.rate)){
   // Resolve against what is under the crosshair now. Flight is visual only.
   const shot=event('shot')
   const o=shot.hit
   if(o&&o.hp>0&&(o!==core||!a.shield)){
    o.hp=Math.max(0,Math.round((o.hp-g.damage)*100)/100)
    if(o===core)a.flash=.043
    a.confirm=.061
    event('hit',shot.target)
   }
   a.cast=.068
  }
  a.adds=a.adds.filter(o=>o.hp>0)
  a.shield=a.adds.some(o=>o.shield)
  if(!core.hp)a.state='won'
 }
 return Object.assign(a,{step})
}
