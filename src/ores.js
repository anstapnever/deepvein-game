import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {minerals,inspect,harvest} from './progression.js'

// The clear central aisle leads directly to the exchange. Keep the rails clear.
const layout=[
 [-.3,13.4,1],[3.7,12.2,3],[-3.9,11.3,6],[-5.8,8.5,0],
 [1.6,8,0],[5.3,7.3,6],[7.9,10.8,4],[8.8,4.3,1],
 [-6.1,4,3],[-4.4,1.7,1],[.9,3.3,3],[4,2,0],[10.3,1,2],
 [13,-2.4,3],[16,1.8,6],[18,-2.3,4],[19.8,4,7],[13.4,6.3,0],
 [15.1,11.7,1],[11.7,13.5,5],[8.8,17.4,3],[4.7,19.6,0],
 [-4.88,17,6],[-9.71,14.2,2],[-12.3,12.3,3],[-14.4,8.3,6],
 [-17.8,7.1,1],[-15.7,3.8,0],[-12.9,2,5],[-18.3,-1.8,4],
 [-13.7,-2,1],[-7.1,-1.3,6],[3.4,-2.4,1],[7.4,-2.7,3],
 [-18,-10.4,3],[-17.5,-14.3,7],[18.1,-12.4,5],[9,-18.5,2],
 [-.3,-17.7,6],[-3,-18,1],[-6.7,-17,3],[-7.4,-13.4,0]
]
const lower=[
 [.81,5.33,13],[-3.88,6.73,9],[4.38,6.18,8],[-6.75,8.55,11],
 [-8.94,10.89,13],[8.74,9.38,12],[12.31,6.34,9],[13.94,3.12,11],
 [9.07,3.91,10],[5.76,2.41,13],[1.89,.43,12],[-2.87,2.1,8],
 [-6.18,.79,13],[-10.95,1.97,8],[-14.27,4.75,10],[-14.11,-.46,14],
 [-12.81,-3.48,11],[-7.43,-2.09,9],[-3.59,-2.83,11],[.88,-3.51,10],
 [4.52,-2.45,9],[8.54,-1.43,15],[12.24,-1.42,13],[14.33,-5.03,8],
 [10.35,-5.72,12],[7.28,-6.93,11],[3.37,-6.56,14],[.65,-9.36,13],
 [-2.63,-10.22,8],[-6.12,-10.43,15],[-9.08,-10.81,12],[-4.54,-13.47,9],
 [1.68,-13.31,11],[6.14,-11.91,8],[10.02,-10.22,10],[-10.63,7.41,12]
]
export function seams({zone=0,scene,rockGeo,ground,rnd,mesh,put,batch,stone,wall,halo,puff,solids,profile,notify}){
 const {sin,cos,hypot}=Math
 const rocks=[],shade=[],outcrops=[]
 const materials=minerals.slice(8*zone,8*zone+8).map(m=>new T.MeshStandardMaterial({
  vertexColors:true,
  color:new T.Color(m.color).multiplyScalar(1.65),emissive:m.color,emissiveIntensity:m.id===0?.02:zone?.126:.086,
  normalMap:stone[1],normalScale:new T.Vector2(.72,.72),roughnessMap:stone[2],roughness:m.id===3?.39:.64,metalness:[3,8,9,10,12].includes(m.id)?.62:.23,map:stone[0],flatShading:true
 }))
 const baseGeo=new T.DodecahedronGeometry(.54,1)
 const shapes=materials.map((m,j)=>{
  const pieces=[]
  for(let i=0;i<18;i++){
   const a=i*2.4,r=.58*Math.sqrt(i/18)
   const crystal=zone===2||zone===3&&j!==0||(zone?[2,4,5,6,7]:[1,5,6]).includes(j)
   const g=j===(zone?1:3)?new T.BoxGeometry(1,1,1).toNonIndexed():crystal?
     new T.CylinderGeometry(.29,.48,1,6,3).toNonIndexed():new T.DodecahedronGeometry(.66,1)
   const pos=g.attributes.position
   const colors=[]
   for(let k=0;k<pos.count;k++){
    const u=pos.getX(k),v=pos.getY(k),w=pos.getZ(k)
    const salt=sin(i*32.51+u*7+w*3+v*6.7)
    const tint=(.82+.38*v+.21*salt)*(.95+.22*cos(i*37.31))
    colors.push(tint,tint*(.95+.1*cos(i)),tint*(.96+.08*sin(i)))
    if(crystal&&v>.48){
     pos.setXYZ(k,u*.17,v+.12*salt,w*.17)
    }else if(!crystal&&j!==(zone?1:3)){
     const f=1+.128*salt
     pos.setXYZ(k,u*f,v*f,w*f)
    }
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   const o=new T.Object3D()
   o.position.set(cos(a)*r,.59+.093*sin(i*6.62)-r*r*.72,sin(a)*r)
   o.rotation.set(r*sin(a)*1.64,i*.43,-r*cos(a)*1.64)
   const s=rnd(.22,.45)
   o.scale.set(s,rnd(.44,.71)*(crystal?1.39:1.09),s*(zone&&j===7?.52:1))
   o.updateMatrix()
   pieces.push(g.applyMatrix4(o.matrix))
  }
  return mergeGeometries(pieces)
 })
 // Keep lanes clear near the lift and the three crossings. Fixed layouts
 // keep a player's discoveries in the same places after reloading.
 function deepLayout(){
  const entries=[]
  const add=(x,z)=>{
   if(solids.some(([a,b,r])=>hypot(x-a,z-b)<r+1.12))return
   if(entries.some(([a,b])=>hypot(x-a,z-b)<2.73))return
   if(zone===2&&[[3,-8.9,4.96],[-10,-7.6,2.6],[12,-1,2.7],[-11,7,2.3],[8,10.6,3.61]].some(([a,b,r])=>hypot(a-x,b-z)<r))return
   if(zone===4&&(ground(x,z)<.53||Math.min(Math.abs(x),Math.abs(Math.abs(x)-10))<1.89))return
   if(z>8&&Math.abs(x)<10||Math.abs(x)<1.32&&z>-1&&z<5)return
   entries.push([x,z,zone*8+[0,1,4,3,5,2,6,7][entries.length%8]])
  }
  if(zone===4)add(-2.7,7.38)
  else add(.82,5.42)
  for(let i=0;i<600&&entries.length<32;i++){
   const a=i*2.39996+zone,r=(zone===2?12.63:15.15)*Math.sqrt(((i*97)%601)/601)
   add(r*cos(a),r*sin(a))
  }
  return entries
 }
 const nodes=(zone>=2?deepLayout():zone?lower:layout).map(([x,z,id],i)=>{
  const y=Math.max(-.17,ground(x,z))
  const obj=new T.Object3D()
  obj.position.set(x,y,z);obj.rotation.y=i*2.13;obj.updateMatrix()
  solids.push([x,z,.59])
  const glint=minerals[id].rarity>1?halo(x,y+1,z,.74,zone?0x9dfffb:0xffda87,.3):null
  rocks.push([x,y+.18,z,1.71,1.04,1.41,0,i*2.13,0,new T.Color(.51,.42,.39)])
  shade.push([x,y+.063,z,3.25,2.71,1,-Math.PI/2,0,0])
  for(let k=0;k<13;k++){
   const a=rnd(0,6.28),r=rnd(.45,1.17),s=rnd(.16,.6)
   const X=x+cos(a)*r,Z=z+sin(a)*r
   outcrops.push([X,ground(X,Z)+s*.09,Z,s*1.12,s*rnd(.6,1.36),s,a,k,k,new T.Color(.56,.43,.34).multiplyScalar(rnd(.6,1.6))])
  }
  return {id,obj,glint,position:obj.position,damage:0,rest:0,kick:0}
 })
 // Share geometry and shadow submissions by mineral. The initial full-size
 // bounds cover every later strike and regrowth without a per-frame rebuild.
 shapes.forEach((shape,j)=>{
  const group=nodes.filter(n=>n.id%8===j)
  if(!group.length)return
  const ore=new T.InstancedMesh(shape,materials[j],group.length)
  ore.castShadow=ore.receiveShadow=true
  group.forEach((n,index)=>{
   n.ore=ore;n.index=index
   ore.setMatrixAt(index,n.obj.matrix)
  })
  ore.computeBoundingSphere()
  scene.add(ore)
 })
 const rock=new T.MeshStandardMaterial({map:wall[0],normalMap:wall[1],roughness:.84})
 batch(rockGeo,rock,rocks).castShadow=true
 batch(baseGeo,rock,outcrops).castShadow=true
 batch(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x1c1018,map:puff,depthWrite:false,transparent:true,opacity:.94}),shade)
 // Debris follows a short ballistic arc, separate from the ordinary chips.
 const pieces=batch(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.43,metalness:.19}),Array.from({length:22},()=>[0,0,0,0,0,0,0,0,0,new T.Color()]))
 const part=new T.Object3D()
 pieces.frustumCulled=false
 // Prime the instanced material while its vertices have zero scale.
 let primed=false
 let origin=null,age=0
 function shatter(dt){
  if(!origin){if(primed)pieces.visible=false;primed=true;return}
  age+=dt
  if(age>.72){pieces.visible=false;origin=null;return}
  pieces.visible=true
  for(let i=0;i<22;i++){
   const a=2.4*i,r=.17+age*(.72+.95*(1+sin(i*12.41)))
   part.position.set(origin.x+r*cos(a),origin.y+.5+age*(1.7+sin(i*4.2))-6.8*age*age,origin.z+r*sin(a))
   const w=Math.max(0,1-age*1.46)*(.092+.044*sin(i))
   part.scale.set(w,w*1.67,w*.87)
   part.rotation.set(a+age*8,i-age*11,age*6)
   part.updateMatrix();pieces.setMatrixAt(i,part.matrix)
  }
  pieces.instanceMatrix.needsUpdate=true
 }
 let target=null
 function update(dt,p,forward,t,lock){
  shatter(dt)
  let best=Infinity,winner=null
  for(const n of nodes){
   if(n.rest>0)n.rest=Math.max(0,n.rest-dt)
   n.kick=Math.max(0,n.kick-dt)
   const growth=Math.max(0,1-n.rest*1.75)
   const size=growth*(1-.073*n.damage-.16*n.kick/.14)
   if(n.obj.scale.y!==size){
    n.obj.scale.y=size
    n.obj.updateMatrix()
    // Move depleted ore underground instead of drawing a flattened cap.
    if(!size)n.obj.matrix.makeTranslation(n.position.x,-100,n.position.z)
    n.ore.setMatrixAt(n.index,n.obj.matrix)
    n.ore.instanceMatrix.needsUpdate=true
   }
   if(n.glint){
    const shine=growth*Math.pow(Math.max(0,sin(t*2.86+n.position.x)),19)
    n.glint.visible=shine>.001
    n.glint.material.opacity=shine
   }
   if(n.rest>0)continue
   const dx=n.position.x-p.x,dz=n.position.z-p.z,d=hypot(dx,dz)
   if(d>1.67||d<.001)continue
   const dot=(dx*forward.x+dz*forward.z)/d
   if(dot<.36)continue
   const score=lock&&n===target?-1:d-.78*dot
   if(score<best){best=score;winner=n}
  }
  target=winner
  return target
 }
 function strike(n){
  const {hits,error}=inspect(profile,n.id)
  if(error||n.rest>0)return
  n.kick=.14
  if(++n.damage<hits)return false
  const result=harvest(profile,n.id)
  n.rest=rnd(30,42);n.damage=0
  origin=n.position;age=0
  for(let i=0;i<22;i++)pieces.setColorAt(i,new T.Color(minerals[n.id].color).multiplyScalar(1.64+.6*cos(i)))
  pieces.instanceColor.needsUpdate=true
  notify(result,n.position)
  return true
 }
 return {nodes,update,strike}
}
