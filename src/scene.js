import * as T from 'three/webgpu'
import {uniform,texture,uv,vec2,vec3,vec4,normalWorld,positionWorld as P,cameraPosition as eye,float,screenUV,screenSize,pass,mrt,output,velocity,reflector,time,mix,normalMap} from 'three/tsl'
import {DynamicLighting} from 'three/addons/lighting/DynamicLighting.js'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'
import {traa} from 'three/addons/tsl/display/TRAANode.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {outpost} from './quarry.js'
import {createSoundscape} from './audio.js'
import {frontier,read} from './hud.js'
import {seams} from './ores.js'
import {inspect,minerals,createProfile,buy,travel,zones} from './progression.js'
import {godrays} from 'three/addons/tsl/display/GodraysNode.js'
import {bilateralBlur} from 'three/addons/tsl/display/BilateralBlurNode.js'
import {depths} from './depths.js'
import {pumpworks} from './pumpworks.js'
import {initialize,prefs,watch,command} from './preferences.js'
import {motionBlur} from 'three/addons/tsl/display/MotionBlur.js'
import {Fn,int} from 'three/tsl'
import {courtPoint} from './encounter.js'
import {gauntlet} from './arena.js'
import {shaftRide} from './lift.js'
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,atan2,hypot}=Math
const clamp=T.MathUtils.clamp
const args=new URLSearchParams(location.search)
const renderer=new T.WebGPURenderer({forceWebGL:args.has('gl'),antialias:false,powerPreference:'high-performance'})
document.body.append(renderer.domElement)
renderer.lighting=new DynamicLighting({maxPointLights:24,maxSpotLights:1,maxDirectionalLights:1,maxHemisphereLights:1})
await renderer.init()
const graphicsDevice=renderer.backend.device?.adapterInfo
const probeGL=renderer.backend.gl
initialize(graphicsDevice??{description:probeGL?.getParameter(probeGL.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)})
renderer.setSize(innerWidth,innerHeight)
renderer.toneMapping=T.ACESFilmicToneMapping
watch(p=>{
 renderer.toneMappingExposure=1.16*p.brightness/100
 if(renderer.getPixelRatio()!==p.scale/100)renderer.setPixelRatio(p.scale/100)
})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap

const previewFloor=new Map([['quarry',0],['crystal',2],['ice',3],['lava',4]]).get(args.get('tour'))??1
const tour=args.has('tour')
const profile=tour?Object.assign(createProfile(),{zone:previewFloor,deepest:previewFloor,tool:previewFloor===1?2:previewFloor+2,pack:previewFloor,glove:previewFloor+1,armor:previewFloor+1}):read()
const first=args.has('bake')?(tour?previewFloor:args.has('quarry')?0:-1):args.has('cave')?-1:profile.zone
const audioLoad=createSoundscape(first===0)
let active=null,transit=null,lift
const cache=new Map(),sharedTextures=new Map()
async function buildZone(zone){
 performance.mark(`build-${zone}`)
 const quarry=zone===0,flood=zone===1,game=zone>=0,crystal=zone===2,frost=zone===3,lava=zone===4
 const deepName=frost?'glacial':lava?'basalt':null
 const isActive=()=>active?.zone===zone&&!transit
 const streaming=!!active
 const yieldFrame=()=>new Promise(requestAnimationFrame)
 let seed=1947
 const rnd=(a=0,b=1)=>a+(b-a)*((seed=(1664525*seed+1013904223)>>>0)/4294967296)

const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.045,99)
const sky=new T.Color(quarry?0xffcb9c:flood?0x6cf7ff:0x2c4976)
scene.background=sky
scene.fog=quarry?new T.FogExp2(0xb3a6a0,.0126):flood?new T.FogExp2(0x123b48,.035):new T.FogExp2(0x273350,.029)
const group=new T.Group();scene.add(group)
function put(obj,x=0,y=0,z=0,parent=scene){parent.add(obj);obj.position.set(x,y,z);return obj}
const mesh=(geo,mat,...rest)=>put(new T.Mesh(geo,mat),...rest)
const light=(c,p,r,x,y,z)=>put(new T.PointLight(c,p,r,2),x,y,z)
const std=props=>new T.MeshStandardMaterial(props)
const basic=(c,f=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(f)})
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const base='/generated/',model=name=>loader.loadAsync(base+name+'.glb')
const ktx=new KTX2Loader().setTranscoderPath(base+'basis/').detectSupport(renderer)
const actorLoad=model('character'),toolLoad=model('pick')
const envLoad=args.has('bake')||args.has('noenv')?null:fetch(base+(deepName?deepName+'.bin.gz':flood?'pump.bin.gz':quarry?'yard.bin.gz':'shore.bin.gz')).then(async r=>{
 if(!r.ok)throw new Error('Rebuild the reflection probe')
 const bytes=r.headers.has("content-encoding")?await r.arrayBuffer():await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const faces=Array.from({length:6},(_,i)=>new T.DataTexture(new Uint16Array(bytes,i*128*128*8,128*128*4),128,128,T.RGBAFormat,T.HalfFloatType))
 const cube=new T.CubeTexture(faces);cube.type=T.HalfFloatType;cube.needsUpdate=true
 return cube
})
const texLoader=new T.TextureLoader(),decode=async(name,srgb=false)=>{
 const x=name.endsWith('gi')||args.has('webp')?await texLoader.loadAsync(base+name+'.webp'):await ktx.loadAsync(base+name+'.ktx2')
 x.flipY=false;x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=[1,2,4,8][prefs.textures]
 if(srgb)x.colorSpace=T.SRGBColorSpace
 return x
}
const tex=(name,srgb=false)=>{
 const id=name+':'+srgb
 if(!sharedTextures.has(id)){
  const result=decode(name,srgb).catch(err=>{sharedTextures.delete(id);throw err})
  sharedTextures.set(id,result)
 }
 return sharedTextures.get(id)
}
const stream=!args.has('bake')&&!args.has('webp')
const maps=n=>Promise.all([tex(n+'-color',true),tex(n+(stream&&n!=='stone'?'-preview':'-normal')),tex(n+'-rough')])
const [vault,nord,gi,bed,wall,stone,probes]=await Promise.all([model(deepName|| (flood?'flooded':quarry?'quarry':'vault')),model('nordic'),tex(deepName?deepName+'-gi':flood?'flooded-gi':quarry?'quarry-gi':'gi'),maps('bed'),maps('wall'),maps('stone'),fetch(base+(deepName?deepName+'.json':flood?'flooded.json':quarry?'outpost.json':'probes.json')).then(r=>r.json())])
performance.mark('assets-'+zone)
const detailNodes=[]
async function finishMaps(){
 try{
  if(stream)await Promise.all(detailNodes.map(async entry=>{
   const [node,name,preview]=entry
   const full=await tex(name+'-normal')
   renderer.initTexture(full)
   entry[3]=full;node.value=prefs.textures===0?preview:full
  }))
 }finally{ktx.dispose()}
}
const probe=(x,z)=>{
 const step=quarry?.2:.4,u=clamp(x*step+6,0,11.999),v=clamp(-z*step+6,0,11.999)
 const i=Math.floor(u)+Math.floor(v)*13
 const c=k=>new T.Color().fromArray(probes[k])
 return c(i).lerp(c(i+1),u%1).lerp(c(i+13).lerp(c(i+14),u%1),v%1)
}
const lm=texture(gi,uv(1)).rgb.pow(2).mul(16)
const viewDir=eye.sub(P).normalize()
const grain=texture(stone[2],P.xy.add(P.zz.mul(.36)).mul(.21)).r
function terrain(maps,floor){
 const [map,norm,rough]=maps
 const m=new T.MeshStandardNodeMaterial()
 const wet=texture(rough,uv().mul(.43)).r.mul(2.6).sub(1.05).add(P.y.mul(.135)).clamp(.04,1)
 const albedo=texture(map).rgb.dot(vec3(.25,.61,.14)).mul(vec3(.53,.62,.73)).mul(wet.mul(.45).add(.51))
 m.colorNode=albedo
 m.emissiveNode=lm.mul(albedo).mul(.48)
 const tangent=texture(norm)
 detailNodes.push([tangent,floor?"bed":"wall",norm])
 m.normalNode=normalMap(tangent,vec2(floor?.88:1.28))
 m.roughnessNode=texture(rough).r.mul(.24).add(wet.mul(.44)).clamp(.11,.94)
 if(flood){
  m.emissiveNode=lm.mul(albedo).mul(.26)
  m.roughnessNode=texture(rough).r.mul(.26).add(.16)
 }
 if(frost){
  const detail=texture(rough,uv().mul(.36)).r
  const snow=normalWorld.y.mul(.84).add(detail.mul(.61)).sub(.26).clamp()
  const ice=mix(vec3(.048,.24,.42),vec3(.63,.83,.95),snow)
  m.colorNode=ice.mul(albedo.mul(1.27).add(.26))
  m.emissiveNode=ice.mul(lm.mul(.124).add(.043))
  m.roughnessNode=detail.mul(.29).add(.11)
 }
 if(lava){
  m.colorNode=albedo.mul(vec3(.26,.24,.33))
  m.emissiveNode=albedo.mul(lm).mul(vec3(.77,.29,.21))
 }
 if(quarry){
  const layers=P.y.mul(1.7).add(P.x.mul(.09)).add(grain.mul(1.9)).sin().mul(.5).add(.5)
  const tone=floor?mix(vec3(.64,.33,.19),vec3(1.16,.86,.61),texture(rough,uv().mul(.128)).r):mix(vec3(.68,.265,.175),vec3(1.09,.67,.44),layers)
  const base=texture(map).rgb.dot(vec3(.3,.6,.1)).mul(tone)
  m.colorNode=base
  m.emissiveNode=base.mul(lm).mul(.32)
  m.roughnessNode=texture(rough).r.mul(.42).add(.45)
 }
 return m
}
function quartz(white,hero=false){
 const m=new T.MeshPhysicalNodeMaterial({roughness:.145,metalness:.11,ior:1.54,clearcoat:.76,clearcoatRoughness:.08,
   transmission:hero?.34:0,thickness:1.08,dispersion:.15,attenuationDistance:2.4,attenuationColor:white?0x95cfff:0x9653ee})
 const axis=uv().x.mul(6).fract(),y=uv().y
 const face=normalWorld.dot(vec3(.8,.23,.46)).mul(.43).add(.48)
 const fres=normalWorld.dot(viewDir).abs().oneMinus().pow(3)
 const seam=axis.oneMinus().min(axis).mul(118).clamp().oneMinus()
 const inclusions=texture(wall[2],vec2(uv().x.mul(5.3),y.mul(1.18).add(P.x.mul(.11)))).r
 const cracks=grain.sub(.63).mul(12).clamp()
 const core=y.mul(3.3).add(face.mul(4.1)).add(inclusions.mul(1.2)).sin().mul(.5).add(.5).pow(3)
 const fibers=texture(bed[1],vec2(P.x.add(P.z).mul(.43),P.y.mul(.042))).r
 const mist=inclusions.mul(.85).add(fibers.mul(.53)).add(grain.mul(.33))
 const pale=white?vec3(.26,.62,.93):vec3(.265,.062,.81)
 const deep=white?vec3(.026,.09,.19):vec3(.052,.008,.174)
 const tints=mix(deep,pale,face.pow(2).mul(.79).add(core.mul(.39)).add(y.max(0).pow(5).mul(.37)).clamp())
 m.colorNode=tints.mul(.56)
 m.emissiveNode=tints.mul(mist.pow(4).mul(white?.23:.39).add(.023)).add(pale.mul(fres.mul(.66).add(seam.mul(.94)).add(cracks.mul(.39)).add(core.mul(.15)))).add(vec3(.88,.69,1).mul(seam.mul(core).mul(1.8)))
 return m
}
const ice=quartz(true),am=quartz(false),prime=quartz(false,true)
let floor,cliff,main
scene.add(vault.scene);vault.scene.updateMatrixWorld(true)
const block=[]
vault.scene.traverse(o=>{
 if(!o.isMesh)return
 const k=o.material.name
 if(k==='floor'){o.material=terrain(bed,true);floor=o}
 else if(k==='schist'){o.material=terrain(wall,false);cliff=o}
 else {o.material=k==='quartz'?ice:o.name==='purple0'?prime:am
 // Keep the outer quartz tips out of the camera arc at the job board.
 if(crystal&&o.name==='purple3'){
  o.position.x-=1.95
  o.updateMatrixWorld(true)
 }
 if(o.name==='purple0')main=o
 block.push(o)}
 o.receiveShadow=true
})
// Partition the stationary vault for camera and crack projection.
function spatialIndex(o){
 const g=o.geometry,xyz=g.attributes.position,idx=g.index
 const bins=new Map(),u=V()
 for(let i=0;i<(idx?.count||xyz.count);i+=3){
  const a=idx?idx.getX(i):i
  u.fromBufferAttribute(xyz,a).applyMatrix4(o.matrixWorld)
  const id=Math.floor(u.x/3)+32*Math.floor(u.y/3)+1024*Math.floor(u.z/3)
  if(!bins.has(id))bins.set(id,[])
  bins.get(id).push(a,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2)
 }
 return Array.from(bins.values(),indices=>{
  const part=new T.BufferGeometry()
  part.setAttribute('position',xyz)
  part.setIndex(indices)
  const box=new T.Box3()
  for(const i of indices)box.expandByPoint(u.fromBufferAttribute(xyz,i))
  part.boundingBox=box;part.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const m=new T.Mesh(part,o.material);m.matrixWorld.copy(o.matrixWorld)
  return m
 })
}
const walls=spatialIndex(cliff)
if(streaming)await yieldFrame()
const edge=quarry?40:22,cell=edge/100
const onBridge=(x,z)=>Math.abs(Math.abs(z)-4.5-1.13*sin(.36*x))<2.28&&[-10,0,10].some(a=>Math.abs(x-a)<1.48)
const heights=new Float32Array(201*201)
const pos=floor.geometry.attributes.position
for(let i=0;i<pos.count;i++){
 const v=V().fromBufferAttribute(pos,i).applyMatrix4(floor.matrixWorld)
 heights[Math.round((v.x+edge)/cell)+201*Math.round((edge-v.z)/cell)]=v.y
}
function ground(x,z){
 if(lava&&onBridge(x,z))return .94
 const u=clamp((x+edge)/cell,0,199.999),v=clamp((edge-z)/cell,0,199.999),i=Math.floor(u)+Math.floor(v)*201
 const row=k=>T.MathUtils.lerp(heights[k],heights[k+1],u%1)
 return T.MathUtils.lerp(row(i),row(i+201),v%1)
}
let rock
nord.scene.updateMatrixWorld(true)
nord.scene.traverse(o=>{if(o.isMesh)rock=o})
const rg=rock.geometry.clone().applyMatrix4(rock.matrixWorld).center()
rg.computeBoundingBox()
const extent=rg.boundingBox.getSize(V())
rg.scale(1/extent.x,1/extent.y,1/extent.z)
const tmp=new T.Object3D()
function batch(geom,mat,items){
 const inst=new T.InstancedMesh(geom,mat,items.length)
 items.forEach(([x,y,z,sx,sy,sz,a,b,c,tint],i)=>{
 tmp.position.set(x,y,z);tmp.rotation.set(a,b,c,'YXZ');tmp.scale.set(sx,sy,sz);tmp.updateMatrix()
 inst.setMatrixAt(i,tmp.matrix);if(tint)inst.setColorAt(i,tint)})
 inst.receiveShadow=true;scene.add(inst);return inst
}
const stoneMat=std({map:rock.material.map,normalMap:rock.material.normalMap,roughnessMap:rock.material.roughnessMap,roughness:.8,normalScale:new T.Vector2(1.4,1.4),side:T.DoubleSide})
const rocks=[],gravel=[]
for(let i=0;i<122;i++){
 const a=i*2.4,r=rnd(15.6,18.9),y=rnd(-.3,13)
 rocks.push([cos(a)*r,y,sin(a)*r,rnd(4,11),rnd(2,5),rnd(3,9),rnd(.88,1.96),-a-PI/2,rnd(-.9,.9),new T.Color(.43,.5,.62).multiplyScalar(rnd(.45,1.4))])
}
for(let i=0;i<170;i++){
 const a=rnd(0,6.283),r=rnd(5,17),x=cos(a)*r,z=sin(a)*r,h=ground(x,z),s=rnd(.21,.86)*(r>12?3.7:1)
 if((Math.abs(x+5)<2.5&&z>0)||h<-.35)continue
 rocks.push([x,h-.035,z,s*1.3,s*rnd(.38,1.1),s,rnd(-.43,.5),a,rnd(-.24,.26),probe(x,z).multiplyScalar(.71).addScalar(.22)])
}
const formations=batch(rg,stoneMat,rocks.slice(122).filter(x=>x[3]<1.3&&Math.hypot(x[0],x[2])>11&&x[2]<-5&&!quarry))
for(let i=0;i<(quarry?13000:5400);i++){
 const a=rnd(0,6.283),r=rnd(2,quarry?31:17),x=cos(a)*r,z=sin(a)*r,y=ground(x,z),s=.016+rnd()**4*.19
 if(y<-.13)continue
 if(!lava||!onBridge(x,z))gravel.push([x,y+.004,z,s,s*rnd(.27,.97),s*rnd(.55,1.5),a,i,rnd(-1,1),probe(x,z).multiplyScalar(.55).addScalar(rnd(.13,.63))])
}
const cobble=std({color:quarry?0xa78064:0x474953,roughness:.51,flatShading:true})
// Limit only the small gravel instances, preserving the horizon on every preset.
const rubble=[true,false].map(large=>{
 const items=gravel.filter(v=>(v[3]>.11)===large)
 const o=batch(large?new T.DodecahedronGeometry(.53):new T.IcosahedronGeometry(.53),cobble,items)
 o.computeBoundingSphere()
 const matrices=o.instanceMatrix.array.slice(),colors=o.instanceColor?.array.slice()
 let lastX=Infinity,lastZ=Infinity,lastTier=-1
 return (x,z,tier)=>{
  if(lastTier===tier&&(tier>=2||hypot(x-lastX,z-lastZ)<2))return
  lastTier=tier;lastX=x;lastZ=z
  const radius=tier===0?12:21
  let count=0
  for(let i=0;i<items.length;i++){
   if(tier<2&&(items[i][0]-x)**2+(items[i][2]-z)**2>radius*radius)continue
   o.instanceMatrix.array.set(matrices.subarray(i*16,i*16+16),16*count)
   if(colors)o.instanceColor.array.set(colors.subarray(i*3,i*3+3),3*count)
   count++
  }
  o.count=count;o.instanceMatrix.needsUpdate=true
  if(colors)o.instanceColor.needsUpdate=true
 }
})
if(streaming)await yieldFrame()
const hemi=put(new T.HemisphereLight(0x98baf3,0x625579,.55),0,1,0)
const sun=put(new T.DirectionalLight(0xa8dcff,1.35),-6,13,-6)
if(quarry){
 hemi.color.set(0x75b0ff);hemi.groundColor.set(0x8192b1);hemi.intensity=1.22
 sun.color.set(0xffcd90);sun.intensity=4.4
 const skyMat=new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
 const ray=viewDir.negate(),sunward=ray.dot(vec3(-.238,.406,-.882).normalize()).max(0)
 const horizon=mix(vec3(1.31,.66,.36),vec3(.016,.165,.495),ray.y.mul(2.48).max(0).pow(.68).clamp())
 const n=texture(wall[2],ray.xz.div(ray.y.max(.015)).mul(.071)).r
 const clouds=n.sub(.51).mul(6).clamp().mul(ray.y.mul(5).clamp()).mul(.28)
 skyMat.colorNode=mix(horizon,vec3(1.6,.85,.56),clouds).add(vec3(1,.62,.3).mul(sunward.pow(87).mul(1.18).add(sunward.pow(620).mul(2.5)).add(sunward.smoothstep(.99945,.99958).mul(21))))
 mesh(new T.SphereGeometry(81,48,24),skyMat).onBeforeRender=function(){this.position.copy(camera.position)}
}else if(flood){
 hemi.color.set(0x77cdff);hemi.groundColor.set(0x35e4d0);hemi.intensity=.42
 sun.color.set(0x86dfff);sun.intensity=1.49
 light(0x32edde,42,10,2,1.63,0)
 light(0x32dfd5,38,9,-6,1.26,-4)
 light(0x86dbff,75,14,-3,11,-4)
}else{
light(0xb276ff,38,15,2,7,-4)
light(0x92e0ff,42,14,-7,3,-6)
light(0x7155ea,53,14,10,2,4)
light(0xf9ad55,51,9,-7,2.45,5)
}
const wetPlane=reflector({resolutionScale:.55,bounces:false})
const waterMat=new T.MeshStandardNodeMaterial({roughness:.15,metalness:.25})
const drift=texture(bed[1],P.xz.mul(vec2(.115,.28)).add(time.mul(.009))).rg.sub(.5)
const waves=texture(stone[1],P.xz.mul(.21).sub(time.mul(.015))).rg.sub(.5)
wetPlane.uvNode=wetPlane.uvNode.add(drift.add(waves).mul(vec2(.012,.028)))
waterMat.colorNode=vec3(.008,.055,.068)
waterMat.emissiveNode=wetPlane.rgb.mul(viewDir.y.abs().oneMinus().pow(2).mul(.57).add(.29)).mul(vec3(.7,.89,1))
waterMat.normalNode=normalMap(vec3(drift.mul(.5).add(.5),1))
if(flood){
 const caustic=drift.x.add(waves.y).abs().mul(31).oneMinus().clamp().pow(3)
 waterMat.colorNode=vec3(.004,.068,.058)
 waterMat.emissiveNode=wetPlane.rgb.mul(vec3(.74,.90,.99)).mul(viewDir.y.abs().oneMinus().pow(2).mul(.66).add(.28))
  .add(vec3(.002,.218,.198).mul(viewDir.y.abs().mul(1.37).add(.15).add(caustic.mul(.41))))
}
if(frost){
 waterMat.roughness=.24;waterMat.metalness=.36
 waterMat.colorNode=vec3(.075,.26,.4)
 waterMat.normalNode=normalMap(texture(stone[1],P.xz.mul(.14)),vec2(.11))
 wetPlane.uvNode=wetPlane.uvNode.add(grain.mul(.0009))
 waterMat.emissiveNode=wetPlane.rgb.mul(.34).add(grain.pow(5).mul(vec3(.23,.44,.61)))
}
if(lava){
 const crust=texture(wall[2],P.xz.mul(.19).add(vec2(time.mul(.025),0))).r
 const flow=texture(stone[1],P.xz.mul(vec2(.12,.49)).add(vec2(time.mul(.057),0))).r
 const heat=flow.mul(2.15).add(crust.mul(1.1)).sub(1.32).clamp()
 waterMat.colorNode=vec3(.054,.02,.01)
 waterMat.emissiveNode=vec3(.162,.004,.001).add(vec3(2.56,.12,.003).mul(heat.pow(2))).add(vec3(1.47,.68,.02).mul(heat.pow(8)))
}
const lake=mesh(new T.PlaneGeometry(26,26),waterMat,3,0,-1);lake.rotation.x=-PI/2;lake.add(wetPlane.target)

if(lava)lake.remove(wetPlane.target)
if(flood||deepName){lake.position.set(0,0,0);lake.scale.setScalar(1.41)}
if(quarry||args.has('dry'))lake.visible=false




const solids=[]
const material=(color,metalness=.15,roughness=.67)=>std({color,metalness,roughness})
const drywood=std({map:stone[0],color:0xb57a50,normalMap:stone[1],roughness:.87})
const steel=material(0x504340,.74,.42),black=material(0x23222a,.68,.4),brass=material(0xc58747,.6,.42)
const enamel=material(0x315457,.46,.32),glass=basic(0xff9831,8),ash=std({map:wall[0],color:0x353547,roughness:.65})
const geoBox=new T.BoxGeometry(1,1,1), cyl=new T.CylinderGeometry(1,1,1,14)
const solidsGroup=put(new T.Group())
function box(m,x,y,z,w,h,d,a=0,parent=solidsGroup){
 const o=mesh(geoBox,m,x,y,z,parent);o.scale.set(w,h,d);o.rotation.z=a;return o
}
function pipeLine(m,p,q,r=.024,parent=solidsGroup){
 const d=q.clone().sub(p)
 const o=mesh(cyl,m,...p.clone().lerp(q,.5).toArray(),parent)
 o.scale.set(r,d.length(),r)
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
function lamp(x,y,z){
 const a=V(x,y-.14,z),b=V(x,y+.14,z)
 pipeLine(glass,a,b,.079)
 for(const sign of [-1,1]){
  const v=V(x,y+.14*sign,z)
  pipeLine(brass,v,v.clone().add(V(0,.056*sign,0)),.125)
 }
 for(let i=0;i<6;i++){
 const d=V(.103*cos(i*PI/3),0,.103*sin(i*PI/3));pipeLine(black,a.clone().add(d),b.clone().add(d),.009)
 }
 pipeLine(black,b,V(x,y+.59,z),.017)
 halo(x,y,z,1.58,0xff8322,.38)
}
function spriteTexture(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [p,a] of [[0,1],[.09,.69],[.3,.26],[.5,.087],[.74,.021],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const puff=spriteTexture()
function halo(x,y,z,s,color,opacity){
 const o=put(new T.Sprite(new T.SpriteMaterial({map:puff,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),x,y,z)
 o.scale.set(s,s,1);return o
}
if(!game)for(const [x,y,z] of [[-7,2.8,5],[-10,2.85,-1],[-12,3.15,-7],[-7,2.9,-11],[7,2.6,10],[10,3.2,-5],[1,2.8,14]]){
 for(let i of [-1,1]){
 const X=x+1.52*i
 box(drywood,X,1.46,z,.23,y+1.12,.26,i*.034)
 box(drywood,X-i*.36,y+.16,z,.19,1.34,.17,-i*.77)
 for(const Y of [.41,y-.36,y+.44])box(steel,X,Y,z,.26,.14,.29)
 solids.push([X,z,.18])
 }
 box(drywood,x,y+.68,z,3.83,.22,.28)
 lamp(x,y,z)
}
const track=x=>deepName?-15.48:flood?-10.67:quarry?-11+.0078*(x+6)**2:-8.15+.019*(x+1)**2
for(let i=0;i<(quarry?66:30);i++){
 const z=(quarry?28:10)-i*.61,x=track(z),h=.13+ground(x,z)
 const tie=box(drywood,x,h-.069,z,1.76,.125,.215,rnd(-.028,.028))
 tie.rotation.y=flood?0:quarry?.0156*(z+6):.04*(z+1)
 for(const d of [-.565,.565]){
 const a=V(x+d,h,z),b=V(track(z-.61)+d,.13+ground(track(z-.61),z-.61),z-.61)
 pipeLine(steel,a,b,.058)
 pipeLine(black,a.clone().add(V(0,-.046,0)),b.clone().add(V(0,-.046,0)),.064)
 box(steel,x+d+.054,h,z,.054,.09,.06)
 }
}
const car=put(new T.Group(),track(5.6),.14+ground(track(5.6),5.6),5.6,solidsGroup);car.rotation.y=flood?0:quarry?.18:.3
solids.push([track(5.6),5.6,.9])
box(steel,0,.28,0,1.32,.18,1.98,0,car)
for(const d of [-1,1]){
 box(enamel,d*.613,.849,0,.075,.95,1.87,-d*.192,car)
 box(brass,d*.71,1.31,0,.09,.059,1.96,0,car)
 for(const z of [-.86,-.31,.31,.86]){
 box(steel,d*.66,.85,z,.075,.98,.096,-d*.192,car)
 for(const y of [.51,.83,1.18])box(brass,d*(.71+(y-.85)*.19),y,z,.038,.041,.041,0,car)
 }
 box(steel,0,.84,d*.925,1.29,.91,.072,0,car)
 for(const j of [-1,1]){
 const p=V(j*.48,.185,d*.67),q=V(j*.66,.185,d*.67)
 pipeLine(black,p,q,.211,car);pipeLine(steel,p,q.clone().add(V(j*.045,0,0)),.088,car)
 }
}
for(const z of [-.968,.968]){
 for(const y of [.46,.82,1.27]){
 box(steel,0,y,z,1.4,.056,.059,0,car)
 for(const x of [-.55,-.48,0,.48,.55])box(brass,x,y,z*1.038,.038,.042,.05,0,car)
 }
 for(const x of [-.58,.58])box(black,x,.85,z,.082,.94,.048,0,car)
 box(brass,0,.948,z*1.05,.288,.164,.035,0,car)
 box(black,0,.948,z*1.08,.231,.101,.03,0,car)
}
const lump=new T.DodecahedronGeometry(.28)
for(let i=0;i<38;i++){
 const o=mesh(lump,i%11?ash:game?brass:am,rnd(-.5,.5),rnd(1.07,1.34),rnd(-.78,.78),car)
 o.rotation.set(i,i*.73,-i);o.scale.y=i%11?.82:1.87
}
if(!game||crystal)for(let j=0;j<1;j++){
 const pts=[]
 for(let i=0;i<=20;i++){
 const f=i/20
 pts.push(V(-12+f*24,14+j*.25-2.15*sin(PI*f),-9+4*j-.98*sin(PI*f)))
 }
 for(let i=1;i<pts.length;i++)pipeLine(black,pts[i-1],pts[i],.018)
 if(j===0)for(let i=1;i<20;i+=3)lamp(pts[i].x,pts[i].y-.54,pts[i].z)
}
function mergeDecor(gr){
 gr.updateMatrixWorld(true)
 const groups=new Map()
 gr.traverse(o=>{
 if(!o.isMesh)return
 if(!groups.has(o.material))groups.set(o.material,[])
 groups.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrixWorld))
 })
 for(const [m,all] of groups){const o=mesh(mergeGeometries(all.map(g=>g.index?g.toNonIndexed():g)),m);o.castShadow=o.receiveShadow=m!==fissure;if(m!==fissure)block.push(...spatialIndex(o))}
 gr.removeFromParent()
}
const fissure=basic(lava?0xff4513:frost?0x74ecff:0xb486ff,lava?4.2:2.2)
const trace=new T.Raycaster()
if(!game||crystal||deepName)for(let j=0;j<17;j++){
 if(streaming&&j%3===0)await yieldFrame()
 let a=j*2.4,y=rnd(3.4,13),prev
 for(let i=0;i<20;i++){
  a+=rnd(-.027,.022);y-=rnd(.08,.36)
  trace.set(V(0,y,0),V(cos(a),0,sin(a)))
  const point=trace.intersectObjects(walls,false)[0]?.point
  if(!point)continue
  point.addScaledVector(trace.ray.direction,-.061)
  if(prev&&point.distanceTo(prev)<1.36)pipeLine(fissure,prev,point,rnd(.006,.018))
  prev=point
 }
}
if(frost||lava){
 scene.fog=new T.FogExp2(lava?0x17162b:0x264769,lava?.031:.033)
 sun.color.set(lava?0x628bdd:0xc1e8ff);sun.intensity=lava?.89:1.28
}
const camp=game?(quarry?outpost:pumpworks)({zone,V,put,mesh,std,basic,batch,box,pipeLine,halo,lamp,light,ground,rnd,solids,scene,solidsGroup,drywood,steel,black,brass,glass,enamel,wall,stone,track,puff}):null
if(streaming)await yieldFrame()
const startBackdrop=scene.children.length
const weather=deepName?depths({zone,scene,V,box,mesh,std,basic,batch,light,halo,pipeLine,lamp,steel,brass,black,stone,wall,rnd,solids,ground,ice}):null
// Keep tall formations outside the playable rim, without moving their collision in exploration.
const backdrop=new T.Group()
if(deepName){
 for(const o of scene.children.slice(startBackdrop))if(o.isMesh||o.isGroup)backdrop.add(o)
}
if(deepName||crystal)backdrop.add(vault.scene)
scene.add(backdrop)
if(streaming)await yieldFrame()
mergeDecor(solidsGroup)
if(streaming)await yieldFrame()
if(!game||crystal){
light(0xffbb79,9,4,-5,1.67,8.4)
light(0xff9745,32,7,-9.9,2.64,-.58)
light(0xffa643,31,8,7,2.46,10)
light(0xffa54c,38,9,10,3.3,-5)
light(0xffb565,30,7,1,2.65,13.85)
}
const rockGeo=new T.DodecahedronGeometry(.54,2)
const vertices=rockGeo.attributes.position
for(let i=0;i<vertices.count;i++){
 const p=V().fromBufferAttribute(vertices,i);p.multiplyScalar(1+sin(p.x*13+p.y*4)*.134+cos(p.z*23-p.x*7)*.11);vertices.setXYZ(i,p.x,p.y,p.z)
}
rockGeo.computeVertexNormals()
const boulders=[]
for(let i=0;i<460;i++){
 const a=i*2.4,r=quarry?rnd(25.7,34.2):(flood||deepName)?rnd(17.7,21.9):rnd(13.7,18.8),size=rnd(.53,3.3)
 const x=r*cos(a),z=r*sin(a),h=ground(x,z)
 if(!quarry&&z>9&&x>-9&&x<9)continue
 boulders.push([x,h+size*.17,z,size,size*rnd(.53,1.54),size*.9,a*.1,a,rnd(-.8,.8),quarry?new T.Color(.84,.54,.36):new T.Color(.18,.24,.31).multiplyScalar(rnd(.38,1.1))])
}
if(!game)for(let i=0;i<183;i++){
 const a=rnd(0,2*PI),r=rnd(7.6,9.05),x=3+cos(a)*r,z=-1+sin(a)*r,s=rnd(.09,.83)
 if(z>3&&x<4)continue
 boulders.push([x,ground(x,z),z,s*1.4,s*rnd(.47,1.16),s,a,a,i,new T.Color(.28,.32,.41)])
}
// Reserve the marker, approach and sight line at every station. Filter after
// scattering so the same seed still gives the same ore and particle layout.
const clearBoulders=game?boulders.filter(([x,,z,w,h,d])=>{
 const radius=.68*Math.max(w,h,d)
 return !camp.stations.some(s=>{
  const side=s.side||1
  const along=(z-s.z)*side
  const dx=Math.max(0,Math.abs(x-s.x)-(s.kind==='orders'?1.38:2.1))
  return Math.hypot(dx,along-clamp(along,-.5,2.85))<radius+.35
 })
}):boulders
batch(rockGeo,std({map:wall[0],normalMap:wall[1],roughness:.46}),clearBoulders)
const chips=new T.OctahedronGeometry(1,0)
const flecks=[]
for(let i=0;i<800;i++){
 const a=rnd(0,6.28),r=rnd(3,15),s=rnd(.009,.037)
 flecks.push([cos(a)*r,19-r*.47+rnd(-2.7,-.56),sin(a)*r,s,s*rnd(1,3),s,0,a,0,new T.Color(.47,.76,1).multiplyScalar(rnd(.4,4))])
}
const bugs=batch(chips,basic(0xa7dfff,3),flecks)
const mist=[]
for(let i=0;i<17;i++){
 const a=i*2.4,p=halo(cos(a)*10,.39,sin(a)*10,quarry?18:9,quarry?0xffb464:lava?0xff6217:flood?0x5cffeb:0x90aeef,quarry?.095:.174)
 p.scale.y=rnd(.84,2.26);mist.push(p)
}
if(lava||frost)bugs.visible=false
const shaftMat=new T.MeshBasicNodeMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false})
shaftMat.colorNode=vec3(.48,.68,1)
shaftMat.opacityNode=uv().y.pow(1.8).mul(uv().x.mul(6.283).sin().abs().pow(2)).mul(.19)
const shaft=mesh(new T.CylinderGeometry(.71,3.1,18,40,1,true),shaftMat,-3.38,9.45,-1.51)
shaft.rotation.z=-.14
const split=mesh(new T.CircleGeometry(1.22,48),basic(0x9dcfff,5),-3,20,-2)
split.rotation.x=PI/2
if(!game||crystal)halo(-3,18.66,-2,6,0x8cc8ff,.46)
const dust=[]
for(let i=0;i<1450;i++){
 const r=rnd(.002,.014)
 dust.push([rnd(-13,13),rnd(.2,10),rnd(-13,13),r,r,r,0,i,0,new T.Color(.47,.74,1).multiplyScalar(rnd(.17,2))])
}
const mote=batch(chips,basic(0xdbeeff,1.5),dust)
const rain=quarry||deepName?[]:Array.from({length:31},()=>[rnd(-3.7,7),rnd(-5.1,4),rnd(0,13)])
const drops=batch(chips,basic(0xabc6ec,1.6),rain.map(()=>[0,0,0,0,0,0,0,0,0]))
const rings=batch(new T.RingGeometry(.954,1,34),new T.MeshBasicMaterial({transparent:true,opacity:.36,depthWrite:false,color:0x86bfff}),rain.map(()=>[0,0,0,0,0,0,0,0,0]))
drops.frustumCulled=rings.frustumCulled=false
if(quarry){
 bugs.visible=drops.visible=rings.visible=shaft.visible=split.visible=false
 mote.material.color.set(0xffb568).multiplyScalar(3.8)
}
if(flood){
 shaft.position.set(-3.21,11.74,-2.85);shaft.scale.y=1.32;shaft.rotation.z=.083
 split.position.set(-4,23.64,-3)
 bugs.visible=false
}
if(lava){
 shaft.visible=split.visible=false
 mote.material.color.set(0xff5614).multiplyScalar(7)
}
const fogStep=t=>{
 if(flood)camp.animate(t)
 if(drops.visible)rain.forEach(([x,z,phase],i)=>{
  const a=(t+phase)%6,b=a-1.6
  tmp.position.set(x,Math.max(0,12.8-5*a*a),z);tmp.rotation.set(0,0,0)
  tmp.scale.set(.008,b<0?.061:0,.008);tmp.updateMatrix();drops.setMatrixAt(i,tmp.matrix)
  tmp.rotation.x=-PI/2;tmp.position.y=.009;tmp.scale.setScalar(b>0&&b<1.1?b*.44:0)
  tmp.updateMatrix();rings.setMatrixAt(i,tmp.matrix)
 })
 if(drops.visible)drops.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true
 bugs.position.y=.135*sin(t*.57)
 mote.rotation.y=t*.013;mote.position.y=sin(t*.38)*.19
 mist.forEach((p,i)=>{
  // Don't composite foreground fog cards across the miner or camera.
  p.position.x=cos(i*2.4)*10+.36*sin(t*.34+i)
  if(zone>=1){
   const d=Math.min(p.position.distanceTo(camera.position),p.position.distanceTo(player.position))
   p.material.opacity=.14*clamp((d-4)/3.8,0,1)
  }
 })
}

if(args.has('bake')){
 const cube=new T.CubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const lens=new T.CubeCamera(.14,70,cube)
 if(flood||deepName)lens.position.set(0,2,3);else if(quarry)lens.position.set(1,2,6);else lens.position.set(-1.8,2.8,1.6)
 lake.visible=false
 await lens.update(renderer,scene)
 lake.visible=!args.has('dry')
 window.probeBytes=[]
 for(let i=0;i<6;i++){
  const raw=await renderer.readRenderTargetPixelsAsync(cube,0,0,128,128,0,i)
  const data=new Uint8Array(raw.buffer)
  let s=''
  for(let k=0;k<data.length;k+=16384)s+=String.fromCharCode(...data.subarray(k,k+16384))
  window.probeBytes.push(btoa(s))
 }
 await new Promise(()=>{})
}else if(envLoad){
 scene.environment=await envLoad
 scene.environmentIntensity=quarry?.37:.52
}

sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:39})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias=-.00037;sun.shadow.normalBias=.032;sun.shadow.mapSize.set(1536,1536)
sun.position.set(-11,16,-6)

if(quarry){
 sun.position.set(-12.15,20.7,-45)
 Object.assign(sun.shadow.camera,{left:-28,right:28,bottom:-26,top:26,far:95})
 sun.shadow.mapSize.set(3072,3072)
 sun.shadow.bias=-.00009
 sun.shadow.camera.updateProjectionMatrix()
}



if(streaming)await yieldFrame()
const actor=await actorLoad
const player=put(new T.Group(),-3.5,0,9.48)
if(zone>=1)player.position.set(0,0,9.16)
if(quarry)player.position.set(-1.47,0,17)
player.add(actor.scene);player.position.y=ground(player.position.x,player.position.z)
const mixr=new T.AnimationMixer(actor.scene),actions={}
const bone=k=>actor.scene.getObjectByName('mixamorig'+k)||actor.scene.getObjectByName('mixamorig:'+k)
const head=bone('Head'),wrist=bone('RightHand'),hips=bone('Hips')
const skin=[]
actor.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;skin.push(o.material);o.frustumCulled=false;o.material.roughness=.82;o.material.emissiveMap=o.material.map}})
for(const clip of actor.animations){
 clip.tracks=clip.tracks.filter(t=>t.name.endsWith('quaternion')&&(clip.name!=='Mine'||!/Hips|Leg|Foot|Toe/.test(t.name)))
 const a=actions[clip.name]=mixr.clipAction(clip)
 if(clip.name==='Mine'||clip.name==='Jump'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}
}
// A longer, braced finishing strike. Resample the upper body in local
// joint space so the feet stay planted and the tool stays socketed.
const finishClip=actions.Mine.getClip().clone()
finishClip.name='BreakOre'
for(const track of finishClip.tracks){
 const src=track.createInterpolant()
 const times=[],values=[],q=new T.Quaternion(),bend=new T.Quaternion()
 for(let i=0;i<=48;i++){
  const t=i/48,phase=t<.44?t*.66:t<.59?.2904+(t-.44)*1.13:.4599+(t-.59)*1.3173
  q.fromArray(src.evaluate(phase*finishClip.duration))
  const brace=Math.sin(Math.PI*clamp(t/.56,0,1))
  const drive=Math.sin(Math.PI*clamp((t-.46)/.54,0,1))
  if(/Spine[12]?\.quaternion/.test(track.name)){
   bend.setFromEuler(new T.Euler(.074*drive-.052*brace,.054*brace-.035*drive,0))
   q.multiply(bend)
  }
  times.push(t);q.toArray(values,i*4)
 }
 track.times=new Float32Array(times);track.values=new Float32Array(values)
}
finishClip.duration=1
actions.BreakOre=mixr.clipAction(finishClip).setLoop(T.LoopOnce)
actions.BreakOre.clampWhenFinished=true
let swing=actions.Mine
let motion
function change(n){
 const a=actions[n]
 if(a===motion)return
 if(motion)motion.fadeOut(.13)
 a.reset().fadeIn(.12).play();motion=a
}
change('Idle')
const lampSpot=put(new T.SpotLight(0xffefd6,16,18,.49,.93,1.12))
lampSpot.castShadow=true;lampSpot.shadow.mapSize.set(1024,1024)
lampSpot.shadow.bias=-.00014;lampSpot.shadow.normalBias=.022;lampSpot.shadow.camera.near=.12
scene.add(lampSpot.target)
const rim=light(0x86bfff,4.7,3.8,-3,3,9)
const shoeShade=mesh(new T.PlaneGeometry(1.64,1.26),new T.MeshBasicMaterial({map:puff,transparent:true,color:0x030308,depthWrite:false,opacity:.84}));shoeShade.rotation.x=-PI/2
const beamMat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
const beamFade=uniform(0)
beamMat.colorNode=vec3(1,.91,.76);beamMat.opacityNode=uv().y.pow(1.5).mul(beamFade).mul(normalWorld.dot(viewDir).abs().mul(3).clamp())
const beam=mesh(new T.CylinderGeometry(.049,2.64,10,48,1,true),beamMat)
// Socket in Mixamo centimetres, midway between thumb and first knuckles.
const tool=put(new T.Group(),11.4,1.8,5.4,wrist)
tool.name='PickGrip'
tool.scale.setScalar(1/wrist.getWorldScale(V()).x)
tool.rotation.set(0,.56,-1.62,'YXZ')
const carry=bone('RightArm'),carryBasis=new T.Quaternion()
let lastArm
function supportTool(){
 lastArm=carry.quaternion.clone()
 carry.parent.getWorldQuaternion(carryBasis).invert().multiply(player.getWorldQuaternion(new T.Quaternion()))
 const lean=cool>0?.086:motion===actions.Run?.091:.175
 carry.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0,0,1).applyQuaternion(carryBasis),-lean))
}
// Temporary hand-tool silhouettes, driven by the same socket as the pickaxe.
const motor=put(new T.Group(),0,0,0,tool)
const casing=std({color:0xe9923a,roughness:.38,metalness:.4})
pipeLine(black,V(0,-.23,0),V(0,.18,0),.033,motor)
box(casing,0,.29,0,.218,.36,.216,0,motor)
for(const y of [.151,.186,.425,.46])pipeLine(steel,V(0,y,0),V(0,y+.02,0),.156,motor)
for(let j=0;j<6;j++)box(black,.112,.23+j*.029,0,.012,.012,.14,0,motor)
box(steel,-.168,.235,0,.044,.29,.042,0,motor)
for(const y of [.09,.36])box(steel,-.119,y,0,.14,.038,.044,0,motor)
const bit=put(new T.Group(),0,.49,0,motor)
pipeLine(steel,V(),V(0,.33,0),.046,bit)
const flute=mesh(new T.ConeGeometry(.096,.32,9),brass,0,.208,0,bit)
for(let i=0;i<21;i++){
 const a=i*.56,r=.076*(1-i/25)
 const o=box(steel,r*sin(a),.067+i*.013,r*cos(a),.052,.021,.027,.24,flute)
 o.rotation.y=a
}
motor.visible=false
const toolScene=await toolLoad.catch(()=>null)
if(toolScene){
 const g=toolScene.scene
 const bounds=new T.Box3().setFromObject(g),c=bounds.getCenter(V()),s=1.04/bounds.getSize(V()).y
 g.scale.multiplyScalar(s);g.position.copy(c).multiplyScalar(-s);g.rotation.z=PI;g.position.y=c.y*s+.25;g.position.x=c.x*s+.006
 g.traverse(child=>{if(child.isMesh)child.castShadow=true})
 tool.add(g)
}else{
 pipeLine(drywood,V(0,-.25,0),V(0,.83,0),.026,tool)
 const shape=new T.CatmullRomCurve3([V(-.36,.68,0),V(-.16,.769,0),V(0,.78,0),V(.14,.761,0),V(.36,.65,0)])
 mesh(new T.TubeGeometry(shape,14,.034,8),steel,0,0,0,tool)
}
let vein=put(new T.Group(),-4.67,ground(-4.67,4.12),4.12)
const core=mesh(rockGeo,std({map:stone[0],normalMap:stone[1],roughness:.52,color:0x565070}),0,.18,0,vein);core.scale.set(2.21,1.1,1.76)
const shardGeo=new T.CylinderGeometry(.09,.17,.84,6,1)
const spikeGeo=new T.ConeGeometry(.091,.27,6)
const gem=std({color:0x863ac7,metalness:.34,roughness:.12,emissive:0x50138e,emissiveIntensity:.8,flatShading:true})
const tooth=mergeGeometries([shardGeo.translate(0,.22,0),spikeGeo.translate(0,.775,0)])
const teeth=put(new T.InstancedMesh(tooth,am,18),0,0,0,vein)
for(let i=0;i<18;i++){
 const a=i*2.4,d=.77*(i/18)**.51
 tmp.position.set(cos(a)*d,.59,sin(a)*d);tmp.rotation.set(d*sin(a),0,-d*cos(a));tmp.scale.setScalar(1.26-d*.71)
 tmp.updateMatrix();teeth.setMatrixAt(i,tmp.matrix)
}
const veinLight=light(0xac53ff,9,4,-4.67,1.56,4.89)
const veinHalo=halo(-4.67,1.24,4.59,3.5,0xbc6bff,.4)
if(game)vein.visible=veinLight.visible=veinHalo.visible=false
if(zone>=1){lampSpot.intensity=frost?8:lava?9:12;rim.intensity=3.5}
if(quarry){
 beam.visible=lampSpot.visible=false
 rim.color.set(0xffd9a4);rim.intensity=1.4
}
const embers=batch(chips,basic(0xffaf4a,6),Array.from({length:90},()=>[0,0,0,0,0,0,0,0,0]))
const splinters=batch(chips,gem,Array.from({length:48},()=>[0,0,0,0,0,0,0,0,0]))
const steps=[]
const wakeMat=new T.MeshBasicMaterial({color:0xc6eaff,transparent:true,opacity:.38,depthWrite:false})
for(let i=0;i<8;i++){
 const ring=mesh(new T.RingGeometry(.974,1,50),wakeMat.clone())
 ring.rotation.x=-PI/2;ring.position.y=-8;ring.frustumCulled=false
 steps.push({ring,age:2})
}
const splash=(flood||crystal)?batch(new T.OctahedronGeometry(1),basic(0xabfff8,1.8),Array.from({length:steps.length*24},()=>[0,0,0,0,0,0,0,0,0])):null
if(splash)splash.frustumCulled=false
function animateSplash(){
 if(!splash)return
 let k=0
 for(const f of steps){
  const t=f.age
  if(t>.63)continue
  for(let j=0;j<24;j++){
   const a=2.39996*j+f.offset
   const lift=(1.8+1.09*sin(j*7.3))*f.force
   const y=.017+lift*t-4.905*t*t
   if(y<=0)continue
   const r=.047+t*(.46+1.04*Math.abs(cos(j*1.3)))*f.force
   tmp.position.set(f.ring.position.x+r*cos(a),y,f.ring.position.z+r*sin(a))
   const scale=(.009+.005*sin(j*2.76))*f.force
   tmp.scale.set(scale,scale*(1.1+Math.abs(lift-9.81*t)*.64),scale)
   tmp.rotation.set(0,-a,.52*cos(t*6.6))
   tmp.updateMatrix()
   splash.setMatrixAt(k++,tmp.matrix)
  }
 }
 splash.visible=k>0||!n;splash.count=n?k:24
 if(k)splash.instanceMatrix.needsUpdate=true
}
let stepId=0
function footfall(water,side){
 sound.step(water)
 if(!water)return
 const f=steps[stepId++%steps.length]
 f.ring.position.copy(bone(side?'LeftFoot':'RightFoot').getWorldPosition(V()))
 f.ring.position.y=.016;f.age=0;f.offset=stepId*1.68;f.force=.63+Math.min(.4,speed*.047)
}
const fx=[]
function burst(j){
 fx.length=0
 const start=game?vein.position.clone().lerp(player.position,.31).add(V(0,.88,0)):vein.position.clone().add(V(.19,1.09,.58))
 for(const [obj,n] of [[embers,90],[splinters,48]]){
 const spark=obj===embers
 for(let i=0;i<n;i++){
 const v=V(rnd(-1,1),rnd(-.3,1.1),rnd(-.18,1)).normalize().multiplyScalar(rnd(.75,spark?8:4.8))
 fx.push({start:start.clone(),v,age:0,t:rnd(.19,spark?.45:.67),d:spark?rnd(.005,.019):rnd(.023,.094),obj,idx:i,spark})
 }}
}
function particles(dt){
 embers.visible=splinters.visible=fx.length>0||!n
 if(!fx.length)return
 for(let i=fx.length-1;i>=0;i--){
 const f=fx[i];f.age+=dt;const a=f.age,r=f.d*Math.max(0,1-a/f.t)
 tmp.position.copy(f.start).addScaledVector(f.v,a);tmp.position.y-=5*a*a
 tmp.scale.set(r,r,r*(f.spark?5:1.9));tmp.lookAt(tmp.position.clone().add(f.v));tmp.updateMatrix()
 f.obj.setMatrixAt(f.idx,tmp.matrix)
 f.obj.frustumCulled=false
 if(a>=f.t)fx.splice(i,1)
 }
 embers.instanceMatrix.needsUpdate=splinters.instanceMatrix.needsUpdate=true
}
const jewel=mesh(new T.OctahedronGeometry(.13),gem);jewel.position.set(0,-8,0);jewel.frustumCulled=false
const key=new Set()
let yaw=.212,pitch=.064,speed=0,vy=0,air=false,held=false,cool=0,hit=0,combo=0,pause=0,quake=0,timer=0,pending=-1,armDist=3.48,goal=3.33
if(zone>=1){yaw=crystal?.138:-.104;pitch=crystal?.178:.093;goal=3.16}
if(quarry){yaw=.029;pitch=.028;goal=4.17}
player.rotation.y=PI-yaw
const canvas=renderer.domElement
const sound=await audioLoad
function equip(id){
 motor.visible=id>=3
 if(toolScene)toolScene.scene.visible=id<3
 flute.visible=id>=4
 casing.color.set([0xffffff,0xffffff,0xffffff,0xf7ac43,0x428998,0xe46230,0x89dfff][id])
 toolScene?.scene.traverse(o=>{
  if(!o.isMesh)return
  o.material.color.set([0xffffff,0xbdedff,0xffb657][id]||0xffffff)
  o.material.metalness=Math.min(.6,id*.21)
 })
}
const duel=game?gauntlet({scene,player,zone,profile,stone,puff,sound,bone,tool,ground}):null
let oldView
function resetGrip(){
 held=false;tap=false;denied=null;pending=-1;cool=0;combo=0;blockedSwing=false
 swing.stop();bit.position.y=.49
}
const veinOrigin=crystal&&main.position.clone()
function challenge(start){
 if(crystal){
  main.position.copy(veinOrigin)
  if(start)main.position.z-=3.8
 }
 const stretch=start?(crystal?1.72:frost?1.43:lava?1.23:1):1
 backdrop.scale.set(stretch,1,stretch)
 backdrop.updateMatrixWorld(true)
 camera.near=.045
 resetGrip();key.clear();speed=0;air=false;vy=0;clearance=0
 if(start){
  oldView={yaw,pitch,rotation:player.rotation.y}
  duel.begin();yaw=0;pitch=-.065;player.rotation.y=PI
 }else{
  duel.leave();yaw=oldView.yaw;pitch=oldView.pitch;player.rotation.y=oldView.rotation
 }
 follow=player.position.y
}
const ui=game?frontier({duel,challenge,prepareArena,prepareLift,resetGrip,scene,ground,solids,player,isActive,profile,zone,tour,ride:depart,canvas,sound,camp,equip,release(){held=tap=false;driftX=driftY=0;key.clear()}}):null
if(streaming)await yieldFrame()
const field=game?seams({zone,scene,rockGeo,ground,rnd,mesh,put,batch,stone,wall,halo,puff,solids,profile:ui.profile,notify:ui.notify}):null
let locked=null,loot=null,flightTime=1
// Buffer short clicks and allow one failed strike per hold on a given seam.
let tap=false,denied=null,blockedSwing=false
addEventListener('keydown',e=>{
 if(!isActive())return
 const code=ui?.paused?e.code:command(e.code)
 if(!ui?.paused&&['Tab','F1','Space'].includes(e.code))e.preventDefault()
 if(!code||ui?.key({code,repeat:e.repeat,preventDefault:()=>e.preventDefault()}))return
 key.add(code)
 if(code==='Space'||e.code==='Tab')e.preventDefault()
})
addEventListener('keyup',e=>{key.delete(command(e.code));if(isActive())ui?.keyUp(e.code)})
function dropCapture(){
 key.clear();held=false;tap=false;driftX=driftY=0
 if(!isActive())return
 if(ui?.freeLook||document.pointerLockElement===canvas)ui?.blur()
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
addEventListener('blur',dropCapture)
document.addEventListener('visibilitychange',()=>{if(document.hidden)dropCapture()})
canvas.addEventListener('mousedown',async e=>{
 if(!isActive()||ui?.paused||ui?.entering||e.button!==0||navigator.webdriver&&!window.virtualPointer)return
 if(ui){
  if(document.pointerLockElement===canvas||ui.freeLook){tap=held=true;denied=null}
  ui.lock()
  return
 }
 sound.enable()
 if(document.pointerLockElement!==canvas){
 try{await canvas.requestPointerLock({unadjustedMovement:true})}catch{try{await canvas.requestPointerLock()}catch{return}}
 }else if(e.button===0)held=true
})
addEventListener('mouseup',()=>held=false)
let lookAfter=0,driftX=0,driftY=0
function turn(x,y){
 yaw+=x
 pitch=clamp(pitch-y,-1.23,1.15)
}
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement){key.clear();held=false}
 else if(isActive()&&!window.virtualPointer&&(document.hidden||!document.hasFocus()))dropCapture()
 else if(document.pointerLockElement===canvas)lookAfter=performance.now()+80
})
addEventListener('mousemove',e=>{
 if(!isActive()||ui?.paused||ui?.entering||document.pointerLockElement!==canvas&&!ui?.freeLook)return
 // Ignore the OS cursor recentering over a menu button on capture.
 if(performance.now()<lookAfter&&Math.hypot(e.movementX,e.movementY)>240)return
 const x=e.movementX*.00168*prefs.sensX/100,y=e.movementY*.00168*prefs.sensY/100*(prefs.invert?-1:1)
 if(prefs.smooth){driftX+=x;driftY+=y}
 else turn(x,y)
})
const ray=new T.Raycaster();const up=V(0,1,0)
const collision=[...walls,...block]
let clearance=0,follow=player.position.y,prevStep=-1
const crystalBounds=game&&!crystal?[]:[[3,-8.9,3.9],[-10,-7.6,1.9],[12,-1,1.6],[crystal?-12.95:-11,7,1.2],[8,10.6,1.15],[-2.5,-14,1.5],[9,-11,2.24],[-13,-1,1.1],[1,15,1.1],[-8,13,.72],[14,7,1.1]]
if(crystal)solids.push(...crystalBounds)
const damp=(x,target,r,dt)=>T.MathUtils.damp(x,target,r,dt)
// Work in character space. The two-cycle sprint crosses the centre line on
// the stock skeleton. Keep the knee and boot on the same side of the hip.
const legs=['Left','Right'].map((side,i)=>({
 side:i===0?1:-1,thigh:bone(side+'UpLeg'),ankle:bone(side+'Foot'),toe:bone(side+'ToeBase'),base:null
}))
const qlocal=new T.Quaternion(),correction=new T.Quaternion()
let bodyLift=0
function plantFeet(dt){
 player.updateMatrixWorld(true)
 const root=player.getWorldQuaternion(new T.Quaternion())
 let low=Infinity
 for(const leg of legs){
  const {thigh,ankle,side,toe}=leg
  leg.base=thigh.quaternion.clone()
  const foot=player.worldToLocal(ankle.getWorldPosition(V()))
  const hip=player.worldToLocal(thigh.getWorldPosition(V()))
  const gap=side*foot.x
  const target=.129+.017*clamp(speed/10.5,0,1)
  const push=clamp(target-gap,0,.17)
  const rot=side*clamp(push/Math.max(.56,hip.y-foot.y),0,.209)
  thigh.parent.getWorldQuaternion(qlocal).invert().multiply(root)
  correction.setFromAxisAngle(V(0,0,1).applyQuaternion(qlocal),rot)
  thigh.quaternion.premultiply(correction)
  thigh.updateMatrixWorld(true)
  const a=ankle.getWorldPosition(V()),t=toe.getWorldPosition(V())
  low=Math.min(low,a.y-.091-Math.max(-.26,ground(a.x,a.z)),t.y-.038-Math.max(-.26,ground(t.x,t.z)))
 }
 const floorOffset=clamp(bodyLift-low,-.207,.081)
 const flight=motion===actions.Run?.058:0
 bodyLift=damp(bodyLift,air?0:floorOffset+flight,air?24:33,dt)
 actor.scene.position.y=bodyLift
}
function tick(dt,timeSec){
 if(ui?.paused)return
 duel?.restorePose()
 const battle=duel?.round,casting=duel?.slot===2
 const p=player.position
 const oldX=p.x,oldZ=p.z
 const f=prefs.smooth?1-Math.exp(-25*dt):1
 turn(driftX*f,driftY*f);driftX*=1-f;driftY*=1-f
 const pad=navigator.getGamepads?.()[0]
 const axis=i=>{const a=pad?.axes[i]||0;return Math.sign(a)*Math.max(0,Math.abs(a)-.16)/.84}
 if(pad&&document.hasFocus())turn(axis(2)*dt*prefs.pad*.028,axis(3)*dt*prefs.pad*.021*(prefs.invert?-1:1))
 const bearing=yaw
 const forward=V(sin(bearing),0,-cos(bearing)),right=V(cos(bearing),0,sin(bearing))
 const dir=forward.clone().multiplyScalar(cos(pitch));dir.y=sin(pitch)
 const move=forward.clone().multiplyScalar(+key.has('KeyW')-key.has('KeyS')-axis(1)).addScaledVector(right,+key.has('KeyD')-key.has('KeyA')+axis(0)).normalize()
 if(battle&&battle.state!=='live'){move.setScalar(0);held=false;tap=false;key.clear()}
 const active=move.lengthSq()>.2,sprint=key.has('ShiftLeft')||key.has('ShiftRight')
 const want=active?(sprint?10.5:6):0
 speed+=clamp(want-speed,-68*dt,(speed>5.9?29:64)*dt)
 const delta=move.multiplyScalar(speed*dt)
 p.add(delta)
 if(battle){
  const [x,z]=courtPoint(p.x,p.z-duel.base)
  p.set(x,p.y,z+duel.base)
 }else{
 for(const [x,z,r] of game?solids:[...solids,...crystalBounds,[vein.position.x,vein.position.z,hit<5?.89:.38]]){
 const dx=p.x-x,dz=p.z-z,d=hypot(dx,dz),limit=r+.32
 if(d<.0001){p.z+=limit;continue}
 if(d<limit){p.x+=dx*(limit/d-1);p.z+=dz*(limit/d-1)}
 }
 if(game)for(const [x,z,w,d] of camp.rects){
  const dx=p.x-x,dz=p.z-z,px=w+.32-Math.abs(dx),pz=d+.32-Math.abs(dz)
  if(px>0&&pz>0){if(px<pz)p.x+=Math.sign(dx||1)*px;else p.z+=Math.sign(dz||1)*pz}
 }
 const limitRadius=quarry?25:flood||deepName?16.18:13.62
 if(hypot(p.x,p.z)>limitRadius){const k=limitRadius/hypot(p.x,p.z);p.x*=k;p.z*=k}
 if(lava&&ground(p.x,p.z)<.42){
  p.x=oldX;p.z=oldZ
  if(ground(oldX+delta.x,oldZ)>.42)p.x+=delta.x
  if(ground(p.x,oldZ+delta.z)>.42)p.z+=delta.z
 }
 }
 const h=battle?duel.height:Math.max(frost?.02:-.26,ground(p.x,p.z))
 if(!air&&key.has('Space')){air=true;vy=5.96;change('Jump')}
 if(air){vy-=15.8*dt;p.y+=vy*dt;if(p.y<=h){air=false;vy=0;sound.step(h<0)}}else p.y=h
 if(!air)p.y=h
 const facing=V(sin(player.rotation.y),0,cos(player.rotation.y))
 const targetNode=battle?null:field?.update(dt,p,facing,timeSec,held||pending>=0)
 if(targetNode)vein=targetNode.obj
 const aim=vein.position.clone().sub(p);aim.y=0
 const check=targetNode&&inspect(profile,targetNode.id)
 const blocked=check?.required
 const castNow=casting&&(held||tap)
 const attempt=!casting&&blocked&&(tap||held)&&denied!==targetNode&&cool<=0&&!air
 tap=false
 if(!held)denied=null
 const near=game?!casting&&!!targetNode&&!check.error:aim.length()<2.21&&aim.normalize().dot(facing)>.57
 const focus=!active&&(held||cool>0)&&(near||attempt||blocked&&blockedSwing&&locked===targetNode)&&(game||hit<5)&&!air
 const targetYaw=castNow?PI-yaw:focus?atan2(aim.x,aim.z):active?atan2(delta.x,delta.z):player.rotation.y
 player.rotation.y+=Math.atan2(sin(targetYaw-player.rotation.y),cos(targetYaw-player.rotation.y))*(1-Math.exp(-21*dt))
 if(!air)change(!active?'Idle':sprint?'Run':'Walk')
 if(motion===actions.Walk)motion.timeScale=1.74
 if(motion===actions.Run)motion.timeScale=1.10
 if(motion===actions.Jump)motion.timeScale=2.48
 for(const leg of legs)if(leg.base)leg.thigh.quaternion.copy(leg.base)
 if(lastArm)carry.quaternion.copy(lastArm)
 if(profile.tool>=3&&game&&cool>0&&swing.isRunning()){
  swing.time=swing.getClip().duration*(swing===actions.BreakOre?.64:.52)
  bit.rotation.y=timeSec*21
  bit.position.y=.49+.031*sin(timeSec*84)
 }
 if(pause<=0)mixr.update(dt);pause-=dt
 if(!casting)supportTool()
 plantFeet(dt)
 if(active&&!air){
 const phase=motion.time/motion.getClip().duration
 const step=Math.floor(phase*(motion===actions.Run?4:2))%2
 if(prevStep!==step)footfall(h<0,step)
 prevStep=step
 }else prevStep=-1
 if(!held)combo=0
 cool-=dt
 if(attempt||(held&&near&&(game||hit<5)&&cool<=0&&!air)){
 locked=targetNode
 blockedSwing=!!attempt
 if(blockedSwing){denied=targetNode;combo=0}
 const final=game?!blockedSwing&&targetNode.damage+1===check.hits:hit===4
 const duration=final?.61:.424/(1+Math.min(.3,combo*.085))
 swing.stop()
 swing=final?actions.BreakOre:actions.Mine
 swing.reset().setDuration(duration).setEffectiveWeight(1).play()
 cool=duration+.025;pending=duration*(final?.59:.46);combo++
 }
 if(game){
  if(pending>=0&&(pending-=dt)<0&&locked===targetNode&&!air){
   if(blockedSwing&&blocked){
    ui.tooHard(targetNode.id,blocked)
    sound.rebound(vein.position)
    pause=.035
   }else if(near&&!blockedSwing){
    const broken=field.strike(targetNode)
    const tint=minerals[targetNode.id].color
    gem.color.set(tint);gem.emissive.set(tint);gem.emissiveIntensity=.38
    hit++
    burst(hit);quake=.112;pause=.04;sound.impact(combo,broken,vein.position,profile.tool)
    if(broken){loot=vein.position.clone();flightTime=0}
   }
  }
  if(loot){
   const k=clamp((flightTime+=dt)/.53,0,1)
   jewel.position.copy(loot).add(V(0,.94,0)).lerp(p.clone().add(V(0,1.1,0)),k*k)
   jewel.position.y+=sin(k*PI)*.63;jewel.rotation.x+=dt*10
   if(k>=1){jewel.position.y=-8;loot=null}
  }
 }else if(pending>=0&&(pending-=dt)<0&&near&&hit<5){
  burst(++hit);quake=.112;pause=.04;sound.impact(combo,hit===5,vein.position)
  if(hit===5){timer=24;jewel.visible=true}
 }
 if(cool<.075&&swing.enabled)swing.setEffectiveWeight(clamp(cool/.075,0,1))
 if(!game&&hit===5){
  timer-=dt
  const k=clamp((24-timer)/.62,0,1)
  jewel.position.copy(vein.position).add(V(0,1.13,0)).lerp(p.clone().add(V(0,1.1,0)),k*k);jewel.position.y+=sin(k*PI)*.72;jewel.rotation.x+=dt*8
  if(k>=1)jewel.position.y=-8
  if(timer<=0)hit=0
 }
 if(!game)teeth.count=hit===5?0:18-2*hit
 veinHalo.material.opacity=hit===5?0:.38+.07*sin(timeSec*2.7)+quake*5
 veinLight.intensity=(hit===5?.35:6.4)+quake*124
 quake=Math.max(0,quake-dt)
 particles(dt)
 for(const f of steps){
  f.age+=dt;f.ring.visible=f.age<1||!n
  if(f.age>=1)f.ring.position.y=-8
  else{f.ring.scale.setScalar(.12+f.age*.83);f.ring.material.opacity=.43*(1-f.age)**2}
 }
 jewel.visible=!!loot||!game||!n
 animateSplash()
 follow=damp(follow,p.y,air?22:14,dt)
 const target=V(p.x,follow+1.1,p.z).addScaledVector(right,.54)
 const ideal=target.clone().addScaledVector(dir,-goal);ideal.y+=.59
 const pivot=V(p.x,follow+1.55,p.z),off=ideal.clone().sub(pivot)
 const range=off.length();ray.set(pivot,off.normalize());ray.far=range+.22
 const obstacle=battle?null:ray.intersectObjects(collision,false)[0]
 const dst=obstacle?Math.max(.19,obstacle.distance-.24):range
 armDist=dst<armDist?dst:damp(armDist,dst,12,dt)
 camera.position.copy(pivot).addScaledVector(off,armDist)
 // Maintain a vertical gap over mineral clusters while orbiting on uneven shores.
 let liftBy=0
 if(field&&!battle)for(const n of field.nodes){
  const d=hypot(camera.position.x-n.position.x,camera.position.z-n.position.z)
  if(d>1.53)continue
  const top=n.position.y+(n.rest>.56?.88:1.49)
  liftBy=Math.max(liftBy,(top+.16-camera.position.y)*clamp((1.53-d)/.68,0,1))
 }
 clearance=Math.max(liftBy,damp(clearance,liftBy,9,dt))
 camera.position.y=Math.max(camera.position.y+clearance,ground(camera.position.x,camera.position.z)+.23,flood?.22:-Infinity)
 camera.rotation.set(pitch-.87*Math.atan2(clearance,Math.max(1.45,armDist))+quake*.042*sin(159*timeSec),-yaw,0,'YXZ')
 camera.fov=damp(camera.fov,Math.atan(Math.tan((prefs.fov+(prefs.boost?12:0)*clamp((speed-6)/4.5,0,1))*PI/360)/camera.aspect)*360/PI,8,dt)
 if(battle){
  // A shoulder camera driven only by input. Keep the hand and the reticle separated.
  const length=pitch>0?Math.min(4.72,1.88/sin(pitch)):4.72
  camera.position.copy(p).addScaledVector(right,.84).addScaledVector(dir,-length)
  camera.position.y+=2.16
  camera.rotation.set(pitch,-yaw,0,'YXZ')
  camera.near=Math.max(.045,length-1.19)
  camera.fov=clamp(61+(prefs.fov-90)*.68+Math.max(0,1.6-camera.aspect)*21,42,96)
 }
 camera.updateProjectionMatrix()
 if(duel){
  const sight=camera.getWorldDirection(V())
  duel.pose(sight,castNow,dt)
  if(duel.step(dt,p.y-h,castNow,sight,ui,camera)){
   const won=battle.state==='won'
   challenge(false)
   ui.finish(won,battle.first)
   return
  }
 }
 if(battle?.finale)lampSpot.intensity=0
 else if(lava)lampSpot.intensity=9
 const heading=V(sin(player.rotation.y),0,cos(player.rotation.y))
 const bp=head.getWorldPosition(V()).add(V(0,.119,0)).addScaledVector(heading,.184)
 weather?.(timeSec,bp,heading)
 const aimLight=heading.clone().multiplyScalar(cos(pitch));aimLight.y=sin(pitch)
 aimLight.lerp(dir,clamp((heading.dot(forward)-.44)*2,0,1)).normalize()
 // Keep the cone visible from the side, clear the view along the lamp axis.
 const alignment=Math.abs(aimLight.dot(dir))
 beamFade.value=battle?0:.019*(1-alignment**4)
 lampSpot.position.copy(bp);lampSpot.target.position.copy(bp).addScaledVector(aimLight,12)
 beam.position.copy(bp).addScaledVector(aimLight,5);beam.quaternion.setFromUnitVectors(up,aimLight.clone().negate())
 rim.position.copy(p).addScaledVector(right,-1.3).addScaledVector(forward,-1.26);rim.position.y+=2.12
 const color=probe(p.x,p.z)
 skin.forEach(m=>{m.emissive.copy(color).multiplyScalar(flood?.044:.063)})
 shoeShade.position.set(p.x,h+.041,p.z)
 // The pick inherits all hand transforms. No world or view offsets.
 camera.updateMatrixWorld();ui?.update(dt,p,targetNode,camera,field.nodes)
 sound.update(camera)
}

camera.position.set(-3.5,2.25,12.5);camera.lookAt(1.25,4.4,-6)
const pipe=new T.RenderPipeline(renderer)
const pass3d=pass(scene,camera)
// Fog, light cones and spray can cross the camera with almost zero
// opacity. They must never replace the motion of opaque surfaces behind them.
const surfaceMotion=Fn(({object,material})=>object.isSprite||material.transparent&&!material.depthWrite?vec4(0):vec4(velocity,0,1))()
const targets=mrt({output,velocity:surfaceMotion})
if(renderer.backend.device)targets.setBlendMode('velocity',new T.BlendMode(T.NormalBlending))
pass3d.setMRT(targets)
const raw=pass3d.getTextureNode('output')
const beauty=args.has('noaa')?raw:traa(raw,pass3d.getTextureNode('depth'),pass3d.getTextureNode('velocity'),camera)
let rays,shafts
if(quarry&&!args.has('norays')&&renderer.backend.device){
 shafts=godrays(pass3d.getTextureNode('depth'),camera,sun)
 shafts.raymarchSteps.value=36;shafts.resolutionScale=.4
 shafts.density.value=.046;shafts.maxDensity.value=.18
 const veil=bilateralBlur(shafts.getTextureNode(),vec2(1),2,.07)
 rays=vec4(veil.rgb.mul(vec3(.87,.46,.16)),0)
}
const glare=bloom(beauty,deepName?.146:.26,.54,1.03)
const corner=screenUV.sub(.5).length()
const vignette=uniform(.65)
const baseFog=scene.fog.density,baseShadow=sun.shadow.mapSize.width
const counts=[bugs,mote].map(o=>[o,o.count])
// Bound the shutter in screen pixels. A reflected highlight should never
// streak across the whole image, even on a missed frame or a fast orbit.
const shutter=pass3d.getTextureNode('velocity').xy.mul(vec2(.308,-.308))
const pixels=shutter.mul(screenSize).clamp(-4096,4096)
const budget=flood?6:28
const limited=pixels.div(pixels.dot(pixels).div(budget*budget).add(1).sqrt()).div(screenSize)
const screenBlur=motionBlur(raw,limited,int(7))
let pipelineID=''
watch(p=>{
 const quality=p.lighting,shadow=p.shadows
 const res=Math.round(baseShadow*[.33,.66,1,1.33][shadow])
 sun.shadow.mapSize.set(res,res)
 const lampSize=[256,512,1024,1536][shadow]
 lampSpot.shadow.mapSize.set(lampSize,lampSize)
 lampSpot.shadow.autoUpdate=shadow>0
 lampSpot.shadow.needsUpdate=true
 if(shafts){
  shafts.raymarchSteps.value=[12,22,36,48][quality]
  shafts.resolutionScale=[.2,.28,.4,.56][quality]
 }
 scene.environmentIntensity=(quarry?.37:.52)*[.6,.85,1,1.1][quality]
 wetPlane.reflector.resolutionScale=[.2,.34,.55,.82][p.reflections]
 for(const tex of [...bed,...wall,...stone,gi]){
  const anisotropy=[1,2,4,8][p.textures]
  if(tex.anisotropy!==anisotropy){tex.anisotropy=anisotropy;tex.needsUpdate=true}
 }
 for(const [node,,preview,full] of detailNodes)node.value=p.textures&&full?full:preview
 for(const [o,n] of counts)o.count=Math.floor(n*[.18,.55,.86,1][p.effects])
 camera.far=[99,99,99,144][p.distance]
 scene.fog.density=baseFog*[1.39,1.16,1,.9][p.distance]
 camera.updateProjectionMatrix()
 glare.strength.value=(deepName?.146:.26)*[0,.6,1,1.15][p.post]
 vignette.value=[0,.38,.65,.72][p.post]
 const id=[p.blur,p.post>0,p.lighting>0].join('-')
 if(pipelineID!==id){
  pipelineID=id
  let lit=p.blur?screenBlur:beauty
  if(rays&&quality)lit=lit.add(rays)
  if(p.post)lit=lit.add(glare)
  pipe.outputNode=lit.mul(corner.pow(2).mul(vignette.negate()).add(1))
  pipe.needsUpdate=true
 }
})
const adapter=renderer.backend.device?.adapterInfo
const gl=renderer.backend.gl
const checkGL=document.createElement('canvas').getContext('webgl2')
const gpuName=checkGL?.getParameter(checkGL.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)
const gpu=adapter?[adapter.vendor,adapter.architecture,adapter.description||gpuName].join(' '):gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
const stats=document.querySelector('#stats')
let api,last=0,n=0,start=0,frames=[],calls=0,arenaPrimed=false
renderer.info.autoReset=false
// Prime all material variants, including the reverse view in the lake.
const primeMeshes=[]
scene.traverse(o=>{if((o.isMesh||o.isSprite)&&o.frustumCulled){o.frustumCulled=false;primeMeshes.push(o)}})
const draw=(now=performance.now(),dt=Math.min((now-last)/1000,.05))=>{
 // While the CSS transition runs, prime a single arena frame without
 // allowing the guardian to advance or hit the player behind the curtain.
 if(ui?.entering){
  last=now
  if(!duel.round||arenaPrimed)return
  arenaPrimed=true
  dt=1/60
 }else arenaPrimed=false
 if(last&&now>last)frames.push(now-last)
 last=now
 if(frames.length>5000)frames.splice(0,1000)
 renderer.info.reset()
 fogStep(now*.001)
 tick(dt,now*.001)
 for(const update of rubble)update(player.position.x,player.position.z,prefs.distance)
 if(args.has('direct'))renderer.render(scene,camera);else pipe.render()
 if(n===0)for(const o of primeMeshes)o.frustumCulled=true
 calls=renderer.info.render.drawCalls
 if(!n++)api={field,ui,duel,detailed:finishMaps(),gpu,frames,ground,sound,player,camera,key,actions,aim:(a,b)=>{yaw=a;pitch=b},pose:(x,z,a,b,d=3.48)=>{player.position.set(x,ground(x,z),z);follow=player.position.y;yaw=a;player.rotation.y=PI-a;pitch=b;goal=d;armDist=d},mine:b=>held=b,state:()=>[hit,motion.getClip().name,motion.time],info:()=>[calls,renderer.info.render.triangles],ready:performance.now()}
 if(now-start>400&&!stats.hidden){
 const recent=frames.slice(-30)
 stats.textContent=Math.round(1000*recent.length/recent.reduce((a,b)=>a+b,0))+' fps  ·  '+calls+' draws\n'+gpu
 start=now
 }
}


 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 function mount(returning){
  last=0;frames.length=0;resize();ui?.activate()
  if(returning){
   swing.stop();bit.position.y=.49
   held=false;tap=false;denied=null;blockedSwing=false;cool=0;pending=-1;air=false;speed=0;vy=0
   if(quarry&&api)api.pose(-11,-6.76,Math.PI,-.03,2.96)
   else if(api)api.pose(0,9.16,crystal?.138:-.104,crystal?.178:.093,3.16)
   else{player.position.set(-11,ground(-11,-6.76),-6.76);yaw=Math.PI;pitch=-.03;goal=2.96;follow=player.position.y;player.rotation.y=0}
  }
  document.title='Deepvein · '+(zones[zone]?.name||'Amethyst Vault')
  sound.changeLevel(quarry,zone)
  draw(performance.now(),1/60)
  window.deep=api
 }
 performance.mark(`prepared-${zone}`)
 // The lift temporarily restores the screen target between compiler slices.
 async function precompile(mirror=false){
  const previous=renderer.getRenderTarget(),mrt=renderer.getMRT()
  try{
   // Water normally draws an entire second scene from inside updateBefore.
   // Compile that camera separately first so it cannot force a synchronous draw.
   if(mirror){
    const view=wetPlane.reflector.getVirtualCamera(camera)
    view.copy(camera)
    lake.visible=false
    renderer.setRenderTarget(wetPlane.reflector.getRenderTarget(view))
    renderer.setMRT(null)
    await renderer.compileAsync(scene,view)
    return
   }
   pass3d.renderTarget.texture.type=renderer.getOutputBufferType()
   renderer.setRenderTarget(pass3d.renderTarget)
   renderer.setMRT(targets)
   await renderer.compileAsync(scene,camera)
  }finally{
   if(mirror)lake.visible=true
   renderer.setMRT(mrt)
   renderer.setRenderTarget(previous)
  }
 }
 let arenaReady,levelReady,warmed=false
 function prepareArena(){
  if(duel.round)return
  return arenaReady??=(async()=>{
   await yieldFrame()
   const objects=duel.prepare()
   const old=[]
   try{
    for(const group of objects)group.traverse(o=>{
     old.push([o,o.visible,o.frustumCulled])
     o.visible=true;o.frustumCulled=false
    })
    performance.mark('arena-prepare')
    if(lake.visible&&!lava)await precompile(true)
    await precompile()
    if(gl)await flushGeometry(new Set(old.map(([o])=>o)))
    performance.mark('arena-ready')
   }finally{
    for(const [o,visible,cull] of old){o.visible=visible;o.frustumCulled=cull}
   }
  })().catch(err=>console.warn('Arena warm-up skipped',err))
 }
 function prepareLift(to){
  lift??=shaftRide(renderer,wall,stone)
  lift.prepare()
  if(to!==undefined)prepare(to).catch(()=>{})
 }
 async function flushGeometry(only){
  if(!gl)return
  // ANGLE may still translate a program on the first actual draw.
  // Issue small groups offscreen and leave the event loop free between them.
  const groups=new Map()
  scene.traverseVisible(o=>{
   if((o.isMesh||o.isSprite||o.isPoints||o.isLine)&&o!==lake&&(!only||only.has(o))){
    if(!groups.has(o.material))groups.set(o.material,[])
    groups.get(o.material).push([o,o.layers.mask])
   }
  })
  const surfaces=[...groups.values()]
  const mask=(group,enabled)=>{for(const [o,bits] of group)o.layers.mask=enabled?bits:0}
  try{
   for(const group of surfaces)mask(group,false)
   for(let i=0;i<surfaces.length;i+=2){
    const pair=surfaces.slice(i,i+2)
    for(const group of pair)mask(group,true)
    const previous=renderer.getRenderTarget(),mrt=renderer.getMRT()
    try{
     renderer.setRenderTarget(pass3d.renderTarget)
     renderer.setMRT(targets)
     renderer.render(scene,camera)
    }finally{
     renderer.setMRT(mrt)
     renderer.setRenderTarget(previous)
    }
    for(const group of pair)mask(group,false)
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(!fence)break
    gl.flush()
    const until=performance.now()+1500
    try{
     do{await yieldFrame()}while(performance.now()<until&&!gl.isContextLost()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
    }finally{gl.deleteSync(fence)}
   }
  }finally{for(const group of surfaces)mask(group,true)}
 }
 function compile(){
  if(n)return
  return levelReady??=(async()=>{
   if(lake.visible&&!lava){
    await precompile(true)
    performance.mark('mirror-'+zone)
   }
   await precompile()
   await flushGeometry()
  })().catch(err=>console.warn('Level warm-up skipped',err))
 }
 function warm(){
  if(warmed||n)return
  warmed=true
  // Render into an isolated target while the lift is moving.
  // No time advancement, sound events, save mutation or player input.
  const previous=renderer.getRenderTarget()
  const target=new T.RenderTarget(24,24)
  try{
   renderer.setRenderTarget(target)
   pipe.render()
  }finally{
   renderer.setRenderTarget(previous);target.dispose()
  }
  performance.mark('warmed-'+zone)
 }
 return {zone,draw,ui,duel,mount,resize,sound,stone,wall,warm,compile}
}

function prepare(zone){
 if(!cache.has(zone))cache.set(zone,buildZone(zone).catch(err=>{cache.delete(zone);throw err}))
 return cache.get(zone)
}

function depart(to){
 if(transit||!active?.ui||active.duel?.round||to===active.zone||!zones[to]||to>profile.deepest+1)return
 performance.mark("boarding")
 const from=active.zone
 const trial={...profile}
 if(to>profile.deepest&&!buy(trial,'lift'))return
 if(!travel(trial,to))return
 lift??=shaftRide(renderer,active.wall,active.stone)
 lift.open(from,to)
 active.ui.hide()
 active.sound.lift()
 performance.mark("moving")
 const trip=transit={from,to,trial,time:performance.now(),next:null,error:null}
 // Let the compositor start the lift animation before any synchronous scene work.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  prepare(to).then(async world=>{
   await lift.prepare()
   await world.compile()
   performance.mark('compiled-'+to)
   await new Promise(requestAnimationFrame)
   world.warm()
   trip.next=world
  }).catch(err=>trip.error=err)
 }))
}

function rideFrame(){
 const trip=transit
 const t=Math.min(1,(performance.now()-trip.time)/4470)
 const prev=renderer.getRenderTarget(),mrt=renderer.getMRT()
 try{
  renderer.setMRT(null);renderer.setRenderTarget(null)
  lift.draw(t,trip.from,trip.to)
 }finally{
  renderer.setRenderTarget(prev);renderer.setMRT(mrt)
 }
 if(t<1||(!trip.next&&!trip.error))return
 const previous=active,snapshot={...profile}
 try{
  if(trip.error)throw trip.error
  Object.assign(profile,trip.trial)
  active=trip.next
  performance.mark("arrived")
  active.mount(!!active.visited||trip.to===0)
  active.visited=true
  active.ui.save()
  active.ui.say(zones[active.zone].name+'   ·   '+(active.zone?'−'+zones[active.zone].depth+' m':'Surface'))
 }catch(err){
  console.error(err)
  Object.assign(profile,snapshot)
  active=previous
  active.mount(false)
  active.ui.say('Lift unavailable   ·   No charge')
 }
 performance.mark("opened")
 transit=null
 // Keep the moving indicator until the destination has drawn its first frame.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!transit)lift.close()}))
}
const stats=document.querySelector('#stats')
addEventListener('keydown',e=>{if(e.code==='F3'){e.preventDefault();stats.hidden=!stats.hidden}})
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);active?.resize()})
active=await prepare(first)
// Share the shaft across all floors and compile its materials while the
// loading screen is still visible, before the first interaction at the lift.
if(first>=0&&!args.has('capture')&&!args.has('bake')){
 lift=shaftRide(renderer,active.wall,active.stone)
 lift.prepare()
 performance.mark('shaft-queued')
}
await active.ui?.prime()
active.mount(false);active.visited=true
document.querySelector('#loading')?.remove()
if(args.has('capture')){
 const {draw,sound}=active
 for(let i=0;i<32;i++)draw(1000+i*1000/60,1/60)
 window.deep.frame=i=>{sound.setTime(i/60);draw(1000+(32+i)*1000/60,1/60)}
}else{
 // Lower assets are never part of the starting yard download.
 // Warm the adjacent zone once a steel pick is equipped.
 let requested=false
 function warmNeighbour(){
  if(requested||active.zone<0||profile.tool<1||tour||transit)return
  requested=true
  if(active.zone>1)return
  const target=1-active.zone
  prepare(target).catch(()=>{requested=false})
 }
 let pausedAt=0,deadline=0
 await renderer.setAnimationLoop(()=>{
  if(transit){rideFrame();return}
  // Menus animate in CSS. Avoid drawing a full frozen scene at monitor speed.
  const now=performance.now()
  if(active.ui?.paused){
   if(now-pausedAt<250)return
   pausedAt=now
  }else{
   pausedAt=0
   if(prefs.limit){
    if(now<deadline-.4)return
    const interval=1000/prefs.limit
    deadline=now-deadline>interval?now+interval:deadline+interval
   }else deadline=0
  }
  active.draw()

  if(!requested&&profile.tool>=1&&!tour&&first>=0&&active.zone<=1)warmNeighbour()
 })
}
