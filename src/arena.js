import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {positionWorld,vec2} from 'three/tsl'
import {guardian,hues} from './guardian.js'
import {encounter,trigger,courtRadius as R,toRim} from './encounter.js'
import {mountainHeart,finaleLength} from './heart.js'
import {gloves,win} from './progression.js'

const {PI,cos,sin}=Math
const v=(...p)=>new T.Vector3(...p)
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const elem=(p,g,m,x=0,y=0,z=0)=>{
 const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
}
const flat=(color,power=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide})
const ring=(parent,r,w,m,y)=>{
 const o=elem(parent,new T.RingGeometry(r-w,r,96),m,0,y,0)
 o.rotation.x=-PI/2
 return o
}
function buildCourt(parent,zone,stone,puff,key){
 const tint=hues[zone],edge=flat(tint,1.55)
 const mat=new T.MeshStandardMaterial({color:[0xbb937c,0x58888e,0x9174ab,0x82abc1,0x724d54][zone],roughness:.62,map:stone[0],normalMap:stone[1]})
 const top=elem(parent,new T.CylinderGeometry(R,R-.5,.55,96),mat,0,-.28)
 const uv=top.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5.75,uv.getY(i)*5.75)
 top.receiveShadow=true
 const brass=flat(0xb39060,.82)
 for(const r of [R-.22,R-.57,R-1.46,5.6,5.45])ring(parent,r,.028,r===R-.57?edge:brass,.008)
 const markers=new T.InstancedMesh(new T.BoxGeometry(.09,.016,.42),edge,64)
 parent.add(markers)
 const temp=new T.Object3D()
 for(let i=0;i<64;i++){
  const a=i*PI/32
  temp.position.set((R-1)*sin(a),.01,(R-1)*cos(a))
  temp.scale.z=i%4?.43:1
  temp.rotation.y=a;temp.updateMatrix();markers.setMatrixAt(i,temp.matrix)
 }
 // Clip warnings where the floor ends, including waves arriving at the far side.
 const onFloor=positionWorld.xz.sub(vec2(parent.position.x,parent.position.z)).length().lessThan(R-.035)
 function ink(color,mul=1){
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  mat.color.set(color).multiplyScalar(mul);mat.maskNode=onFloor
  return mat
 }
 const warning=ink(0xff4825,2.1),wash=ink(0xfc3315),crest=ink(tint,1.55)
 wash.transparent=true;wash.opacity=.36;wash.depthWrite=false
 const white=ink(0xffdaa1,2.3)
 const shards=new T.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:.38,roughness:.26,metalness:.19,flatShading:true})
 const columns=new T.OctahedronGeometry(1)
 // Reuse one geometry per shape across the whole spell pool.
 const ringShape=(r,w)=>new T.RingGeometry(r-w,r,96)
 const circleEdge=ringShape(1,.054),fill=ringShape(.982,.981),clockFace=ringShape(1,.033)
 const waveFace=ringShape(1,.045),echoFace=ringShape(1,.024),shockFace=ringShape(1,.055)
 const strip=new T.BoxGeometry(2,.013,16),rail=new T.BoxGeometry(.045,.025,16)
 const centerStrip=new T.BoxGeometry(1,.036,1),fissure=new T.BoxGeometry(1,.047,1)
 const plane=(g,geo,m,y)=>{const o=elem(g,geo,m,0,y);o.rotation.x=-PI/2;return o}
 const plume=new T.Group(),spell=new T.Group()
 for(let i=0;i<9;i++){
  const angle=i*2.39,r=i===0?0:.15+.055*i
  const crystal=elem(plume,columns,i%3?shards:edge,sin(angle)*r,.19+.047*i,cos(angle)*r)
  crystal.scale.set(i%3?.16:.045,.25+.26*Math.abs(cos(angle)),i%3?.19:.071)
  crystal.rotation.z=-sin(angle)*.39;crystal.rotation.x=cos(angle)*.39
 }
 elem(spell,columns,edge).scale.set(.19,.42,.19)
 for(let k=1;k<5;k++)elem(spell,columns,shards,.055*sin(k),.33*k,0).scale.setScalar(.155-.023*k)
 function batch(source){
  const out=new T.Group()
  for(const mat of [shards,edge]){
   const parts=source.children.filter(c=>c.material===mat).map(c=>{
    c.updateMatrix();return c.geometry.clone().applyMatrix4(c.matrix)
   })
   elem(out,mergeGeometries(parts),mat)
   parts.forEach(g=>g.dispose())
  }
  return out
 }
 const blast=batch(plume),missile=batch(spell)
 let primeIndex=0
 const hazard=Array.from({length:12},()=>{
  const p=group(parent)
  const circle=group(p)
  plane(circle,circleEdge,warning,.05)
  plane(circle,fill,wash,.044)
  const clock=plane(circle,clockFace,white,.054)
  const beam=blast.clone(),comet=missile.clone()
  p.add(beam,comet)
  const ray=group(p)
  elem(ray,strip,wash,0,.05,8)
  for(const s of [-1,1])elem(ray,rail,warning,s,.057,8)
  const wave=plane(p,waveFace,crest,.22)
  const echo=plane(p,echoFace,white,.13)
  const trail=elem(ray,centerStrip,crest,0,.1,0)
  const crack=elem(ray,fissure,white,0,.14,0)
  const shock=plane(p,shockFace,crest,.17)
  // Prepare one real effect per frame before the first warning, outside camera range.
  let warmed=false
  function draw(m,core,prime){
   if(prime&&!warmed){
    p.position.y=-200;p.visible=true;warmed=true
    p.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
    return
   }
   if(warmed&&p.position.y===-200){p.traverse(o=>{if(o.isMesh)o.frustumCulled=true});p.position.y=0}
   p.visible=!!m;if(!m)return
   const t=m.t-m.delay,impact=Math.max(0,1-Math.abs(t)/.48)
   p.position.set(m.x,0,m.z);p.rotation.y=m.angle
   circle.visible=m.kind==='pool';ray.visible=m.kind==='lane';wave.visible=m.kind==='wave'
   if(circle.visible){
    circle.scale.setScalar(m.r)
    clock.scale.setScalar(Math.max(.04,1-m.t/m.delay))
   }
   if(wave.visible){wave.scale.setScalar(t<0?1.52+.15*sin(20*t):Math.max(1,m.r));wave.material=t<0?warning:crest}
   echo.visible=wave.visible&&t>.11
   if(echo.visible)echo.scale.setScalar(Math.max(.1,m.r-.67))
   shock.visible=circle.visible&&t>=0
   if(shock.visible){
    shock.scale.setScalar(m.r*(.27+.79*(1-impact)))
    shock.position.y=.1+.24*impact
   }
   if(ray.visible){
    ray.scale.set(m.r,1,toRim(m.x,m.z,m.angle)/16)
    const frac=Math.min(1,m.t/m.delay)
    trail.scale.set(t<0?.055:1.84*impact,1+impact*4,16*frac)
    trail.position.z=8*frac
    crack.visible=t>=0
    crack.scale.set(.22*impact,1+impact*7,16)
    crack.position.set(0,.14+.13*impact,8)
   }
   comet.visible=circle.visible&&t<0&&t>-.77
   if(comet.visible){
    const f=1+t/.77,u=1-f
    comet.position.set((core.x-m.x)*u,core.y*u+sin(f*PI)*3.6+.12,(core.z-m.z)*u)
    comet.rotation.set((core.z-m.z)*.08,0,(m.x-core.x)*.08)
    comet.scale.setScalar(.65+f*.65)
   }
   beam.visible=circle.visible&&t>=0&&impact>0
   beam.scale.set(m.r,3.1*impact,m.r);beam.rotation.y=t*1.5
  }
  return draw
 })
 const helpers=[]
 const minions=Array.from({length:3},()=>{
  const baby=group(parent)
  helpers.push(baby)
  baby.scale.setScalar(zone===2?1.36:1.18)
  elem(baby,new T.OctahedronGeometry(.64),mat).scale.y=1.32
  const gem=elem(baby,new T.OctahedronGeometry(.45),edge,0,0,.36)
  const hoop=ring(baby,.75,.043,edge,0)
  hoop.rotation.x=PI/6
  for(const s of [-1,1])elem(baby,new T.ConeGeometry(.18,.8,5),brass,.47*s,.43,0).rotation.z=-s*.47
  return (o,t)=>{
   baby.visible=!!o;if(!o)return
   baby.position.set(o.x,o.y+.12*sin(t*7),o.z)
   hoop.rotation.y=t*4
   gem.rotation.y=t*5
  }
 })
 // One instanced draw for the rising shards, impact plumes and moving fronts.
 const flecks=new T.InstancedMesh(columns,edge,640)
 flecks.frustumCulled=false;parent.add(flecks)
 const ember=new T.Object3D()
 function spray(a){
  let n=0
  function splinter(x,y,z,size,h,tilt,heading){
   if(n>=640||x*x+z*z>R*R)return
   ember.position.set(x,y,z)
   ember.rotation.set(tilt,heading,0,'YXZ')
   ember.scale.set(size,h,size)
   ember.updateMatrix();flecks.setMatrixAt(n++,ember.matrix)
  }
  if(a.state==='live')for(const m of a.marks){
   const age=m.t-m.delay
   if(age<0){
    const f=m.t/m.delay
    for(let i=0;i<10;i++){
     const phi=i*2.4+a.time*3.1,d=(1-f)*1.38+.52
     splinter(a.core.x+d*cos(phi),a.core.y+sin(phi*3)*d*.75,a.core.z+d*sin(phi),.046,.06+.15*f,phi,phi)
    }
   }else if(m.kind==='lane'){
    const len=toRim(m.x,m.z,m.angle),s=sin(m.angle),c=cos(m.angle)
    for(let i=0;i<52;i++){
     const f=i/52,t=age-f*.135
     if(t<=0)continue
     const l=len*f,w=m.r*sin(i*19.3)*.86,k=Math.sin(t*PI/.49)
     const h=k*(.35+.76*Math.abs(cos(i*7.15)))
     splinter(m.x+l*s+w*c,h*.74,m.z+l*c-w*s,.085*k,h,-.62,m.angle)
    }
   }else{
    const wave=m.kind==='wave',count=wave?116:26
    const k=wave?1:Math.sin(age*PI/.48)
    for(let i=0;i<count;i++){
     const phi=2*PI*i/count+age*.43
     const d=wave?m.r-.21*cos(i*4):m.r*(.32+age*1.3)
     const h=(.16+.3*Math.abs(cos(i*14.87)))*k
     splinter(m.x+sin(phi)*d,wave?.23:h+age*1.25,m.z+cos(phi)*d,.058*k,h,wave?-.74:.68,phi)
    }
   }
  }
  flecks.count=n;flecks.visible=n>0
  if(n)flecks.instanceMatrix.needsUpdate=true
 }
 const boss=guardian(zone,parent,stone,puff)
 const dome=elem(parent,new T.IcosahedronGeometry(3.26,1),new T.MeshBasicMaterial({color:tint,wireframe:true,transparent:true,opacity:.31,depthWrite:false}))
 // The same geometry is used for rendering and hit tests. Ignore glows and warning effects.
 const ray=new T.Raycaster()
 const draw=(a,p,s)=>{
  boss(a,p,s)
  spray(a)
  dome.visible=a.shield&&a.state==='live'
  if(dome.visible){dome.position.copy(a.core);dome.rotation.y=a.time*.4}
  hazard.forEach((draw,i)=>draw(a.state==='live'?a.marks[i]:null,a.core,i===primeIndex))
  if(primeIndex<7)primeIndex++
  minions.forEach((draw,i)=>draw(a.state==='live'?a.adds[i]:null,a.time))
 }
 draw.key=key
 draw.cast=(a,origin,direction,hand,near)=>{
  ray.set(origin,direction);ray.near=near;ray.far=48
  parent.updateWorldMatrix(true,true)
  const plane=parent.position.y
  const floor=direction.y<-.001?(plane-origin.y)/direction.y:Infinity
  let distance=Math.min(39,floor),hit=null
  for(const h of ray.intersectObjects(boss.surfaces,false)){
   if(h.distance>=distance)break
   hit=a.core;distance=h.distance;break
  }
  // Each orbiting gem has a visible halo. Only the gem under the cursor can be broken.
  for(let i=0;i<a.adds.length;i++){
   const helper=helpers[i]
   if(!helper?.visible)continue
   const center=helper.getWorldPosition(v())
   const point=ray.ray.intersectSphere(new T.Sphere(center,.73*helper.scale.x),v())
   if(!point)continue
   const d=origin.distanceTo(point)
   if(d>=near&&d<distance){distance=d;hit=a.adds[i]}
  }
  return {origin:hand.clone(),hit,target:ray.ray.at(distance,v()).sub(parent.position)}
 }
 return draw
}

export function gauntlet({scene,player,zone,profile:s,stone,puff,sound,bone,tool,ground}){
 const stage=group(scene,0,[7.28,10.94,5.93,4.26,4.26][zone],[5.8,0,3.12,1.35,0][zone])
 stage.visible=false
 // Keep the set of lights constant. Adding a light on entry recompiles
 // every lit material in the mine, its reflection and the arena.
 const rig=group(scene,...stage.position.toArray())
 const key=new T.PointLight(zone===4?0xff9b66:0xffebd6,0,13)
 key.position.set(2.6,5.1,.65);rig.add(key)
 const height=stage.position.y,base=stage.position.z
 let finale,court,round=null,slot=1,ending=0,tier=-1,rest=0,time=0,returnTo
 const arm=bone('LeftArm'),elbow=bone('LeftForeArm'),hand=bone('LeftHand')
 const gaunt=group(scene),gold=new T.MeshStandardMaterial({color:0xe9af5f,metalness:.48,roughness:.37})
 const leather=new T.MeshStandardMaterial({color:0x2f2533,map:stone[0],roughness:.55})
 const energy=flat(0x75dfff,3)
 elem(gaunt,new T.CylinderGeometry(.111,.089,.255,10),leather)
 for(const y of [-.11,.072,.119])elem(gaunt,new T.CylinderGeometry(.115,.114,.027,10),gold,0,y,0)
 for(const y of [-.078,.047])elem(gaunt,new T.CylinderGeometry(.112,.112,.012,10),energy,0,y,0)
 for(let i=0;i<6;i++){
  const theta=i*PI/3
  const j=elem(gaunt,new T.OctahedronGeometry(.048),energy,.105*sin(theta),0,.105*cos(theta))
  j.scale.y=1.55
 }
 const aura=new T.Sprite(new T.SpriteMaterial({map:puff,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.54}))
 aura.scale.setScalar(.73);gaunt.add(aura)
 const up=v(0,1,0),wand=v(),left=v(),q=new T.Quaternion(),baseArm=arm.quaternion.clone(),baseElbow=elbow.quaternion.clone()
 gaunt.name='Crystal gauntlet'
 let posing=false,raised=0
 function restorePose(){
  if(posing){arm.quaternion.copy(baseArm);elbow.quaternion.copy(baseElbow);posing=false}
 }
 function aim(b,end,dir,weight){
  const from=end.getWorldPosition(v()).sub(b.getWorldPosition(v())).normalize()
  const basis=b.parent.getWorldQuaternion(new T.Quaternion())
  q.setFromUnitVectors(from,dir).multiply(basis).premultiply(basis.invert())
  b.quaternion.slerp(b.quaternion.clone().premultiply(q),weight)
 }
 const coat=new T.MeshStandardMaterial({roughness:.42,metalness:.37})
 const inlay=flat(0xffc292)
 const plates=['Left','Right'].map(side=>{
  const socket=bone(side+'Arm'),lower=bone(side+'ForeArm'),pad=group(scene)
  elem(pad,new T.SphereGeometry(1,12,7,0,PI*2,0,PI*.54),coat).scale.set(.168,.146,.173)
  elem(pad,new T.CylinderGeometry(.166,.169,.019,12),gold,0,-.01,0)
  const trim=elem(pad,new T.CylinderGeometry(.167,.17,.013,12),inlay,0,.014,0)
  const plate=elem(pad,new T.CylinderGeometry(.154,.139,.086,10),coat,0,-.063,0)
  return ()=>{
   pad.visible=!!s.armor
   if(!pad.visible)return
   const shoulder=socket.getWorldPosition(v()),fore=lower.getWorldPosition(v())
   pad.position.copy(shoulder).lerp(fore,.19)
   pad.quaternion.setFromUnitVectors(up,shoulder.sub(fore).normalize())
   trim.visible=s.armor>=3;plate.visible=s.armor>=2
  }
 })
 let suit=-1
 function pose(dir,fire,dt){
  const g=gloves[s.glove]
  tool.visible=slot===1;gaunt.visible=slot===2
  if(tier!==s.glove){
   tier=s.glove;energy.color.set(g.color).multiplyScalar(3.1)
   aura.material.color.set(g.color)
  }
  if(suit!==s.armor){
   suit=s.armor;coat.color.set([0xffffff,0x74452e,0xbc6333,0x553382,0x588da5,0x332737][suit])
   inlay.color.set(gloves[suit].color).multiplyScalar(1.65)
  }
  if(slot!==2){raised=0;for(const place of plates)place();return}
  baseArm.copy(arm.quaternion);baseElbow.copy(elbow.quaternion);posing=true
  const strength=round?.cast??rest
  // Free look must not drag the wrist behind the shoulder. Keep the
  // forearm in the miner's forward hemisphere while the body turns.
  const yaw=player.rotation.y,front=v(sin(yaw),0,cos(yaw)),side=v(cos(yaw),0,-sin(yaw))
  const target=fire||strength>0?1:0
  raised=round?1:T.MathUtils.damp(raised,target,target?32:10,dt)
  const to=dir.clone()
  to.addScaledVector(front,Math.max(0,.39-to.dot(front)))
  to.y+=strength*.46
  to.normalize()
  const upper=front.clone().multiplyScalar(.24).addScaledVector(side,.18);upper.y=-1
  const lower=front.clone().addScaledVector(side,-.18);lower.y=-.29
  aim(arm,elbow,upper.normalize().lerp(to,raised).normalize(),.94)
  aim(elbow,hand,lower.normalize().lerp(to,raised).normalize(),1)
  for(const place of plates)place()
  wand.copy(hand.getWorldPosition(v()))
  left.copy(elbow.getWorldPosition(v()))
  gaunt.position.copy(wand).lerp(left,.32)
  gaunt.quaternion.setFromUnitVectors(up,wand.clone().sub(left).normalize())
  aura.scale.setScalar(.63+strength*1.9)
 }
 const sparks=group(scene),effects=[],shots=[]
 sparks.name='Gauntlet effects'
 const flare=flat(0xffcd83,2.7)
 const ready=trigger()
 // One short exposure along the aim ray. Impact and damage happen in the same frame.
 const brass=flat(0xffad52,1.7),tip=flat(0xffefd3,3.4)
 const pools=Array.from({length:3},()=>{
  const bullet=group(sparks)
  bullet.name='Tracer'
  const body=elem(bullet,new T.CylinderGeometry(.013,.013,.076,7),brass)
  body.rotation.x=PI/2
  elem(bullet,new T.ConeGeometry(.013,.034,7),tip,0,0,.055).rotation.x=PI/2
  const line=elem(bullet,new T.CylinderGeometry(.009,.002,1,5),tip)
  line.rotation.x=PI/2
  const flash=elem(bullet,new T.ConeGeometry(.045,.24,5),flare)
  flash.rotation.x=PI/2
  return b=>{
   bullet.visible=!!b
   if(!b)return
   const f=Math.min(1,b.age/b.life),length=b.origin.distanceTo(b.end)
   const travel=length*(b.field?.08+.92*f:.12+.88*f)
   bullet.position.copy(b.origin)
   bullet.lookAt(b.end)
   bullet.translateZ(travel)
   const l=b.field?Math.min(travel,1.4+length*.46,length*(1-f)*3.4):Math.min(travel,1.75+tier*.12,length*.47)
   const width=b.field?2.5:1
   line.scale.set(width,l,width);line.position.z=-l/2
   flash.visible=b.age<(b.field?.042:.025)
   flash.scale.setScalar(b.field?1.5:1)
   flash.position.z=.13-travel
  }
 })
 function shoot(ray,local){
  const end=ray.target.clone()
  if(local)end.add(stage.position)
  shots.push({origin:ray.origin,end,age:0,field:!local,life:local?.062:.089})
  sound.magic('shot',wand)
  return ray
 }
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),flare,160)
 dust.frustumCulled=false;sparks.add(dust)
 const tmp=new T.Object3D()
 function explode(o,n=13){
  const origin=v(o.x,o.y??.2,o.z).add(stage.position)
  for(let i=0;i<n;i++){
   const a=i*2.4,l=1+Math.random()*4
   effects.push({p:origin,t:0,v:v(l*cos(a),Math.random()*7-1,l*sin(a))})
  }
 }
 function event(type,o){
  if(type==='hit')explode(o,5)
  if(type==='blast')explode(o,23)
  if(type==='hurt')explode({x:o.x,y:o.y+1.16,z:o.z},16)
  sound.magic(type,type==='blast'?v(o.x,.45,o.z).add(stage.position):null,zone)
 }
 function choose(n){
  if(round&&round.state!=='live')return
  slot=n
  tool.visible=n===1;gaunt.visible=n===2
 }
 function prepare(){
  court??=buildCourt(stage,zone,stone,puff,key)
  if(zone===4)finale??=mountainHeart(stage,stone,puff,sound)
  return [stage,gaunt,sparks]
 }
 function begin(){
  if(round)return
  prepare()
  key.intensity=[74,135,75,81,289][zone]
  returnTo=player.position.clone()
  choose(2)
  player.position.set(0,height,base+4.9)
  stage.visible=true;ending=0;round=encounter(s)
  shots.length=effects.length=0;sound.magic('start')
 }
 function leave(){
  if(!round)return
  if(round.finale)finale.stop()
  key.intensity=0
  player.position.copy(returnTo)
  stage.visible=sparks.visible=false;round=null;shots.length=effects.length=0
  choose(1)
 }
 function step(dt,air,fire,dir,ui,camera){
  time+=dt
  rest=Math.max(rest-dt,0)
  const g=gloves[s.glove]
  for(const b of shots)b.age+=dt
  while(shots.length&&shots[0].age>=shots[0].life)shots.shift()
  if(round){
   const pos=player.position.clone().sub(stage.position)
   if(round.state==='live'){
    round.step(dt,pos,air,fire&&slot===2,(type,o)=>{
     if(type!=='shot')return event(type,o)
     return shoot(court.cast(round,camera.position,dir,wand,camera.near),true)
    })
    if(round.state!=='live'){
     const victory=round.state==='won'
     if(victory){
      round.first=win(s);ui.save();explode(round.core,110);sound.reward()
      if(zone===4){round.finale=true;finale.begin(camera,round.core,court.key)}
     }
     if(victory)sound.magic('end')
    }
   }else{ending+=dt;round.hurt=Math.max(0,round.hurt-dt)}
   court(round,pos,Math.min(1,.27+round.time*2.5)*(round.state==='won'?Math.max(.001,1-ending*1.7):1))
   if(round.finale){
    round.elapsed=ending
    if(round.skip)round.skipFade=(round.skipFade||0)+dt
    if(ending>=finaleLength||round.skipFade>=.5)return true
    finale.draw(camera,ending)
   }else{
    if(round.state==='won'){
     round.returnTime=ending
     if(ending>1.2&&!round.chimed){round.chimed=true;sound.recall()}
    }
    if(ending>2.45)return true
   }
  }else{
   if(ready(dt,slot===2&&fire,g.rate)){
    rest=.16
    // A short, visible segment from the hand towards the reticle.
    // Clip to sloping terrain without testing the entire rock field.
    const target=camera.position.clone()
    const start=Math.max(.15,wand.clone().sub(target).dot(dir))
    for(let d=start+.32;d<=start+16;d+=.32){
     target.copy(camera.position).addScaledVector(dir,d)
     if(target.y<=ground(target.x,target.z))break
    }
    shoot({origin:wand.clone(),target},false)
   }
  }
  const list=shots
  sparks.visible=!!(effects.length||list.length)
  if(!sparks.visible)return
  pools.forEach((draw,i)=>draw(list[i]))
  let i=0
  for(let j=effects.length-1;j>=0;j--){
   const e=effects[j],t=e.t+=dt
   if(t>.51){effects.splice(j,1);continue}
   if(i>=160)continue
   tmp.position.copy(e.p).addScaledVector(e.v,t);tmp.position.y-=7*t*t
   tmp.scale.setScalar(.057*(1-t/.51));tmp.scale.y*=2.1
   tmp.rotation.set(3*j,t*11,j);tmp.updateMatrix();dust.setMatrixAt(i++,tmp.matrix)
  }
  dust.count=i;dust.instanceMatrix.needsUpdate=true
 }
 sparks.visible=false;choose(1)
 return {choose,prepare,begin,leave,step,pose,restorePose,height,base,get slot(){return slot},get round(){return round}}
}
