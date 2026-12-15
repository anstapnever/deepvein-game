import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const V=(...args)=>new T.Vector3(...args)
const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
export const finaleLength=10.5

// The cut geode sits at the last guardian's position. The chamber and all
// its lights, the lava falls and the floor remain part of the live scene.
export function mountainHeart(stage,stone,puff,sound){
 const root=new T.Group()
 stage.add(root);root.visible=false
 const add=(obj,p=root)=>{p.add(obj);return obj}
 const mesh=(geo,mat,p)=>add(new T.Mesh(geo,mat),p)
 const basic=(color,k)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(k)})
 const basalt=new T.MeshStandardMaterial({color:0x473540,map:stone[0],normalMap:stone[1],roughness:.49,metalness:.28,flatShading:true})
 const lining=new T.MeshStandardMaterial({color:0x87faff,flatShading:true,vertexColors:true,emissive:0x1cb6c9,emissiveIntensity:.24,roughness:.2,metalness:.28})
 const shell=add(new T.Group()),pieces=[]
 // Radial slabs with rough stone outside and mineral teeth pointing in.
 const R=2.24
 for(let i=0;i<9;i++){
  const slab=add(new T.Group(),shell),a=i*2*PI/9
  slab.rotation.y=a
  const geo=new T.SphereGeometry(R,5,10,PI/2-PI/9,2*PI/9,.08,PI-.18)
  const pos=geo.attributes.position
  for(let k=0;k<pos.count;k++){
   const p=V().fromBufferAttribute(pos,k)
   const r=1+.056*sin(p.y*4+p.x*6+p.z*3)+.041*cos(p.z*7-p.y*1.2)
   p.multiplyScalar(r)
   pos.setXYZ(k,p.x,p.y,p.z)
  }
  const rock=geo.toNonIndexed()
  rock.computeVertexNormals()
  mesh(rock,basalt,slab)
  const cluster=[]
  for(let j=0;j<52;j++){
   const u=PI*(.09+.83*j/52),w=.28*sin(j*2.4+i)
   const axis=V(sin(w)*sin(u),cos(u),cos(w)*sin(u))
   const h=.32+.31*(.5+.5*sin(j*8+i*2))
   const g=new T.CylinderGeometry(.025,.212,h,5,1).toNonIndexed()
   const c=new T.Color().setHSL(.47+.16*(.5+.5*sin(i+j*2.7)),.87,.48+.17*cos(j*3))
   const colors=[]
   for(let k=0;k<g.attributes.position.count;k++){
    const v=g.attributes.position.getY(k)>0?1.47:.32
    colors.push(c.r*v,c.g*v,c.b*v)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.clone().negate()))
   g.translate(...axis.multiplyScalar(R-h*.43).toArray());cluster.push(g)
  }
  mesh(mergeGeometries(cluster),lining,slab)
  pieces.push({slab,a})
 }
 const heart=add(new T.Group())
 const stoneHeart=new T.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.26,emissive:0x39cbd4,emissiveIntensity:.36,flatShading:true})
 const crown=new T.OctahedronGeometry(1.04,1)
 const palette=[0x10b7c2,0xd1ffff,0x08589d,0x2dffcc,0xa1fcff,0x34a9fb]
 const colors=[]
 for(let i=0;i<crown.attributes.position.count/3;i++){
  const c=new T.Color(palette[(7*i+Math.floor(i/3))%palette.length])
  for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)
 }
 crown.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(crown,stoneHeart,heart)
 heart.scale.set(.92,1.49,.92)
 const filigree=basic(0xffdc8b,2.1)
 const perimeter=new T.OctahedronGeometry(1.08)
 const edge=new T.EdgesGeometry(perimeter)
 const bars=[]
 for(let i=0;i<edge.attributes.position.count;i+=2){
  const a=V().fromBufferAttribute(edge.attributes.position,i),b=V().fromBufferAttribute(edge.attributes.position,i+1)
  const g=new T.CylinderGeometry(.014,.014,a.distanceTo(b),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),a.clone().sub(b).normalize()))
  g.translate(...a.lerp(b,.5).toArray());bars.push(g)
 }
 mesh(mergeGeometries(bars),filigree,heart)
 const glimmer=add(new T.Sprite(new T.SpriteMaterial({map:puff,color:0x62faff,opacity:.55,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
 const flecks=add(new T.InstancedMesh(new T.OctahedronGeometry(1),basic(0xffdda0,2.7),216))
 flecks.frustumCulled=false
 const tmp=new T.Object3D()
 const beam=mesh(new T.CylinderGeometry(.62,.15,19,32,1,true),new T.MeshBasicMaterial({color:0x9ffff6,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false}))
 const initial=new T.PerspectiveCamera(),target=new T.PerspectiveCamera()
 const center=V()
 let last=0,angle=0,light
 function begin(camera,core,key){
  initial.copy(camera)
  root.visible=true;last=-1;light=key
  root.position.set(core.x,0,core.z)
  root.getWorldPosition(center)
  angle=Math.atan2(camera.position.x-center.x,camera.position.z-center.z)
  shell.rotation.y=angle
 }
 function stop(){
  root.visible=false
  if(light){light.position.set(2.6,5.1,.65);light.color.set(0xff9b66);light.intensity=289}
 }
 function draw(camera,t){
  if(last<.84&&t>=.84)sound.finale('rise')
  if(last<3.45&&t>=3.45)sound.finale('open')
  if(last<5.38&&t>=5.38)sound.finale('reveal')
  last=t
  const rise=ease(.28,2.23,t),crack=ease(2.1,3.56,t),unfold=ease(3.42,5.73,t)
  const lift=ease(3.64,6.43,t),pull=ease(4.76,10.32,t)
  const pulse=Math.exp(-((t-3.72)**2)*7.9)
  const height=2.56+.81*lift+.069*sin(t*2)
  shell.position.y=-2.2+4.76*rise
  shell.scale.setScalar(.05+.95*rise)
  shell.rotation.y=angle+.63*rise+.06*t
  for(const [i,{slab,a}] of pieces.entries()){
   const r=.13*crack+unfold*(2.63+.22*sin(i*4.5))
   slab.position.set(sin(a)*r,-unfold*(2.32+.17*sin(i*5.4)),cos(a)*r)
   slab.rotation.x=unfold*(1.23+.28*cos(i))
   slab.rotation.z=unfold*.19*sin(i*3)
  }
  heart.position.y=height
  heart.rotation.y=t*.76+.46*unfold
  heart.visible=rise>.965
  lining.emissiveIntensity=.21+.41*crack+.37*pulse
  stoneHeart.emissiveIntensity=.08+.19*crack+1.24*pulse+.07*sin(4*t)
  glimmer.position.y=height;glimmer.scale.setScalar(4.95+6*pulse)
  glimmer.material.opacity=.29*crack
  beam.position.y=height+9.5;beam.material.opacity=(.11+.12*pulse)*unfold
  light.position.set(root.position.x+2.45,5.23,root.position.z+1.8)
  light.color.set(0xffac55).lerp(new T.Color(0x3defff),unfold)
  light.intensity=67+29*crack+180*pulse
  const u=Math.max(0,t-3.45)
  for(let i=0;i<flecks.count;i++){
   const a=i*2.4+.35*u,seed=(i*73%217)/217
   const r=.79+(1.2+seed*5)*(1-Math.exp(-u*1.14))
   const y=2.14+u*(2.96+2.51*sin(i))-.78*u*u
   tmp.position.set(r*sin(a),i%3?y:((i*.534+u*.87)%7.7),r*cos(a))
   const w=(.018+.032*seed)*Math.min(1,u*6)*(i%3?Math.max(0,1-u/4):.59)
   tmp.scale.set(w,w*(i%3?2.5:1.37),w);tmp.rotation.set(i+u*.86,a,u*1.45)
   tmp.updateMatrix();flecks.setMatrixAt(i,tmp.matrix)
  }
  flecks.instanceMatrix.needsUpdate=true
  const blend=ease(0,1.95,t),pan=angle-.31+.071*t
  const distance=9.45-2.25*ease(1,3.6,t)+5.94*pull
  target.position.copy(center).add(V(sin(pan)*distance,3.96+.82*cos(t*.57)+1.48*pull,cos(pan)*distance))
  target.lookAt(center.x,center.y+height-.55*lift,center.z)
  camera.position.lerpVectors(initial.position,target.position,blend)
  camera.quaternion.slerpQuaternions(initial.quaternion,target.quaternion,blend)
  camera.fov=T.MathUtils.lerp(initial.fov,47+6*pull,blend)
  camera.near=.09;camera.updateProjectionMatrix()
 }
 return {begin,draw,stop}
}
