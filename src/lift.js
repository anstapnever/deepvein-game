import {zones} from './progression.js'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function shaftRide(renderer,wall,stone){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.045,90)
 const lit=(color,power=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power)})
 const iron=new T.MeshStandardMaterial({color:0x385469,normalMap:stone[1],metalness:.32,roughness:.56})
 const rock=new T.MeshStandardMaterial({color:0x7289a1,map:wall[0],normalMap:wall[1],normalScale:new T.Vector2(1.3,1.3),flatShading:true})
 const rust=new T.MeshStandardMaterial({color:0xef8951,map:stone[0],normalMap:stone[1],metalness:.31})
 const amber=lit(0xff9435,2.8),ice=lit(0x30e4ef,2)
 const cage=new T.Group()
 scene.add(cage,camera)
 const batches=new Map(),bars=new Map(),o=new T.Object3D()
 function shape(m,g,x,y,z,a=0,b=0){
  o.scale.setScalar(1);o.rotation.set(0,b,a);o.position.set(x,y,z);o.updateMatrix()
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(g.applyMatrix4(o.matrix))
 }
 const cube=new T.BoxGeometry()
 function bar(m,x,y,z,w,h,d,a=0,b=0){
  o.rotation.set(0,b,a);o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix()
  if(!bars.has(m))bars.set(m,[])
  bars.get(m).push(o.matrix.clone())
 }
 function weld(root){
  for(const [m,matrices] of bars){
   const inst=new T.InstancedMesh(cube,m,matrices.length)
   matrices.forEach((matrix,i)=>inst.setMatrixAt(i,matrix))
   root.add(inst)
  }
  bars.clear()
  for(const [m,all] of batches)root.add(new T.Mesh(mergeGeometries(all),m))
  batches.clear()
 }
 const rockShape=new T.DodecahedronGeometry(4.74,1)
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7,x=8*Math.sin(a),z=-8*Math.cos(a)
  for(let k=0;k<15;k++){
   const g=rockShape.clone()
   const v=g.attributes.position
   for(let j=0;j<v.count;j++){
    const f=1+.116*Math.sin(v.getX(j)*3+k)*Math.cos(v.getY(j)*3+i)
    v.setXYZ(j,v.getX(j)*f,v.getY(j)*1.51*f,v.getZ(j)*f)
   }
   shape(rock,g,x*1.44,10-k*10,z*1.44,k,i)
  }
  bar(iron,x*.76,-60,z*.76,.31,162,.28,0,-a)
  if(i%2===0)bar(rust,x*.72,-60,z*.72,.13,160,.13,0,-a)
  for(let j=0;j<=12;j++){
   const y=1-j*10
   bar(iron,x*.75,y,z*.75,3,.34,.48,0,-a)
   bar(rust,x*.74,y+1.08,z*.74,2.87,.065,.073,0,-a)
   if(!(i%2)){
    for(const yy of [y+1.89,y+2.79])bar(iron,x*.738,yy,z*.738,1.28,.09,1.23,0,-a)
    bar(j<6?amber:ice,x*.682,y+2.34,z*.682,.24,.8,.23)
   }
   bar(j<6?amber:ice,x*.719,y+.11,z*.719,1.53,.082,.077,0,-a)
   bar(iron,x*.753,y-4.92,z*.753,.13,10.45,.13,((j+i)%2?1:-1)*.266,-a)
  }
 }
 for(const d of [-1,1]){
  for(let j=0;j<4;j++)bar(j===2?rust:iron,d*(2.34+j*.13),-60,-2.96,.068,155,.079)
  bar(iron,d*1.98,-60,-2.57,.16,157,.2)
 }
 weld(scene)
 for(let j=-7;j<=7;j++)bar(iron,j*.21,-.64,-1.44,.029,1.16,.043)
 for(const y of [-1.16,-.11,1.61])bar(iron,0,y,-1.44,3.54,.103,.12)
 bar(rust,0,-.053,-1.41,3.54,.041,.13)
 for(const d of [-1,1]){
  bar(iron,d*1.48,.09,-1.34,.14,3.13,.14)
  bar(amber,d*1.48,.08,-1.255,.025,2.67,.028)
 }
 for(let i=-6;i<7;i++)bar(iron,i*.244,-1.14,0,.22,.035,3)
 bar(iron,0,-1.2,0,3.39,.2,3.14)
 weld(cage)
 scene.background=new T.Color(0x05141d)
 scene.fog=new T.FogExp2(0x0b2938,.063)
 const bulb=new T.PointLight(0xffad6a,39,13)
 const outside=new T.PointLight(0x27cffa,192,16)
 scene.add(bulb,outside,new T.HemisphereLight(0xdee4ff,0x663324,.9))
 const overlay=document.createElement('div')
 overlay.className='ride shaft'
 overlay.innerHTML='<span></span><b aria-hidden="true"></b><div aria-hidden="true" class="shaftLine"><i></i></div><div class="rideStatus" role="status"><i aria-hidden="true"></i><strong></strong><em aria-hidden="true"></em></div>'
 const span=overlay.firstChild,reading=span.nextSibling,status=overlay.querySelector('strong')
 const line=overlay.querySelector('.shaftLine i'),cool=new T.Color(0x27ecfa)
 function open(from,to){
  overlay.style.setProperty('--curtain','1')
  line.style.transform='scaleX(0)'
  overlay.classList.toggle('up',from>to)
  span.textContent='Level '+String(to+1).padStart(2,'0')+'  ·  '+zones[to].name
  reading.textContent=from?'−'+zones[from].depth+' m':'Surface'
  status.textContent=from>to?'Ascending':'Descending'
  document.body.append(overlay)
 }
 function draw(f,from,to){
  if(f===1&&status.textContent!=='Loading level')status.textContent='Loading level'
  const travel=f*f*(3-2*f),depth=120*(from>to?1-travel:travel),metres=zones[from].depth*(1-travel)+zones[to].depth*travel
  cage.position.y=-depth
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  camera.position.set(0,.85-depth,.51)
  camera.rotation.set((from>to?.07:-.223)*Math.sin(f*Math.PI)-.135,.085*Math.sin(f*5),0,'YXZ')
  bulb.position.set(.9,1.37-depth,.16)
  outside.position.set(-2,-depth-3.4,-4)
  outside.color.set(0xff9853).lerp(cool,depth/120)
  const shown=(metres>.5?'−':'')+Math.round(metres)+' m'
  if(reading.textContent!==shown)reading.textContent=shown
  overlay.style.setProperty('--curtain',String(Math.max(0,1-6*f,6*f-5)))
  line.style.transform='scaleX('+travel+')'
  renderer.render(scene,camera)
 }
 let ready
 function prepare(){
  return ready??=renderer.compileAsync(scene,camera).catch(err=>console.warn('Lift warm-up skipped',err))
 }
 return {open,draw,prepare,close(){overlay.remove()}}
}
