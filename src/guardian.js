import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos}=Math
export const hues=[0xff9d31,0x37ffe2,0xe8a1ff,0x68dcff,0xff5314]
const V=(...v)=>new T.Vector3(...v)

// Animate a few articulated pieces. Each piece is welded by surface finish.
export function guardian(zone,parent,stone,puff){
 const root=new T.Group();parent.add(root)
 const color=hues[zone],c=new T.Color(color)
 const skin=new T.MeshStandardMaterial({vertexColors:true,map:stone[0],normalMap:stone[1],roughness:.47,flatShading:true})
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.3,flatShading:true})
 const glow=new T.MeshBasicMaterial({color:c.clone().multiplyScalar(zone<2?2.5:3.65)})
 const body=[0x995e3f,0x386977,0x7847ba,0x67c5e6,0x482a39][zone]
 const dark=[0x37242a,0x163346,0x2b1956,0x21557d,0x241825][zone]
 const rim=[0xe3ad61,0x79dccd,0xe1a9ff,0xc8f7ff,0xd15b2e][zone]
 const groups=new Map(),limbs=[]
 const obj=new T.Object3D()
 function joint(x,y,z,phase,type){
  const m=new T.Group();m.position.set(x,y,z);root.add(m)
  limbs.push({m,phase,type,y});return m
 }
 function facet(p,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0,shape=0){
  const geo=shape===1?new T.ConeGeometry(1,2,6):shape===2?new T.OctahedronGeometry(1):shape===3?new T.BoxGeometry(1.8,1.8,1.8):new T.DodecahedronGeometry(1,0)
  const g=geo.index?geo.toNonIndexed():geo
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix()
  g.applyMatrix4(obj.matrix)
  const mat=tint===null?glow:(tint===rim||shape===2?metal:skin)
  const colors=[],t=new T.Color(tint??0xffffff)
  for(let i=0;i<g.attributes.position.count;i++)colors.push(t.r,t.g,t.b)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(!groups.has(p))groups.set(p,new Map())
  const map=groups.get(p);if(!map.has(mat))map.set(mat,[])
  map.get(mat).push(g)
 }
 function link(p,a,b,r,tint,pointed=false){
  const u=V(...a),v=V(...b),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().sub(u).normalize())
  const rot=new T.Euler().setFromQuaternion(q)
  facet(p,...u.clone().lerp(v,.5).toArray(),r,u.distanceTo(v)*.59,r,tint,rot.x,rot.y,rot.z,pointed?1:0)
 }
 const sides=[-1,1]
 const orb=(x,y,z,r)=>facet(root,x,y,z,r,r*1.23,r,null,0,0,0,2)
 if(zone===0){
  // A sandworm breaching a scree cone. Each overlapping collar bends on its own.
  for(let i=0;i<7;i++){
   const r=1.53-i*.108
   const seg=joint(0,-3.33+i*.501,-sin(i*.52)*1.11,i,'collar')
   facet(seg,0,0,0,r,.76,r,dark)
   facet(seg,0,.14,0,r*.97,.565,r*.97,null)
   facet(seg,0,.26,0,r,.59,r,body)
   for(let j=0;j<9;j++){
    const a=j*PI*2/9+i*.1
    facet(seg,sin(a)*r*.89,.02,cos(a)*r*.89,.41,.44,.24,j%3?body:rim,.14,a,0,2)
   }
  }
  const head=joint(0,.41,.18,0,'maw')
  facet(head,0,0,-.33,1.51,1.52,1.35,body)
  facet(head,0,0,.48,1.36,1.36,.57,dark)
  facet(head,0,0,1.03,.42,.42,.12,null)
  for(let i=0;i<24;i++){
   const a=i*PI/12,x=sin(a),y=cos(a)
   link(head,[x*.91,y*.91,.91],[x*.49,y*.49,1.32],.122,i%2?rim:0xf9d59f,true)
   facet(head,x*1.08,y*1.08,.71,.17,.19,.29,i%4?body:null,0,0,-a)
  }
  for(let i=0;i<6;i++){
   const a=i*PI/3
   const jaw=joint(0,0,0,a,'jaw')
   head.add(jaw);jaw.position.set(1.08*sin(a),1.08*cos(a),.54)
   facet(jaw,0,.29,.05,.82,.58,.98,body,.3,0,0)
   facet(jaw,0,.41,.47,.71,.44,.77,rim,.28,0,0,2)
   link(jaw,[0,.31,-.47],[0,1.38,-1.08],.35,body,true)
   link(jaw,[0,.16,.64],[0,-.51,1.58],.31,0xffdfab,true)
   for(const s of sides)link(jaw,[s*.37,.1,.46],[s*.25,-.36,1.14],.18,rim,true)
   facet(jaw,0,.36,.98,.12,.22,.08,null,0,0,0,2)
  }
  for(let i=0;i<19;i++){
   const a=i*2.4,r=1.3+(i%4)*.29
   facet(root,r*sin(a),-3.38,r*cos(a),.58,.37+(i%3)*.2,.51,i%2?body:dark,0,a,a)
  }
 }else if(zone===1){
  const w=1.92
  facet(root,0,.06,-.42,w,1.12,1.71,dark)
  for(let j=0;j<5;j++){
   const a=j*.52-.8
   facet(root,0,.56-.53*a*a,-.25-a,w*1.05,.88,.59,j%2?body:rim,a*.4)
   facet(root,0,.52-.53*a*a,-.19-a,w*1.04,.817,.54,null,a*.4)
  }
  facet(root,0,-.15,1,.98,.87,.76,body)
  for(const s of sides){
   for(let i=0;i<4;i++){
    const leg=joint(s*w*.69,-.16,.72-i*.61,i*PI+s,'leg')
    const k=[s*(1.45-.08*i),.47,(1-i)*.5]
    link(leg,[0,0,0],k,.25,body)
    facet(leg,...k,.3,.31,.32,rim)
    link(leg,k,[s*(1.85-.11*i),-1.81,(1-i)*.84],.245,dark,true)
    link(leg,k,[s*1.67,.9,(1-i)*.51],.13,rim,true)
   }
   const arm=joint(s*.72,-.4,1.13,s,'claw')
   {
    link(arm,[0,0,0],[s*1.59,.6,1.16],.45,dark)
    facet(arm,s*1.74,.64,1.15,.75,.72,.56,body)
    for(const j of sides){
     link(arm,[s*1.72,.64,1.22],[s*1.38,.64+j*.66,1.73],.37,rim)
     link(arm,[s*1.38,.64+j*.66,1.73],[s*.79,.64+j*.17,2.02],.29,body,true)
    }
   }
   for(let j=0;j<3;j++)orb(s*(.36+.175*j),.05+.062*j,1.72-.11*j,.142-.025*j)
   link(root,[s*.08,.21,1.71],[s*.97,.55,1.36],.19,dark)
   for(let i=0;i<4;i++)link(root,[s*.75,.54,-.45*i],[s*(1.2+i*.21),1.63,-.65*i],.21,rim,true)
  }
 }else{
  const spirit=zone===2,ice=zone===3
  facet(root,0,0,0,1.32,1.33,.94,dark)
  for(let j=0;j<4;j++){
   facet(root,0,-j*.44,.05,1.26-j*.18,.61,.77-j*.08,body,0,.27*j)
   facet(root,0,-j*.44-.18,.04,1.16-j*.18,.53,.71-j*.08,null,0,.27*j)
  }
  facet(root,0,1.12,.33,.83,.95,.73,body)
  facet(root,0,1,.65,.68,.86,.57,dark)
  facet(root,0,.19,.95,.48,.67,.37,rim,0,0,0,2)
  facet(root,0,.19,1.16,.31,.51,.26,null,0,0,0,2)
  for(const s of sides){
   facet(root,s*.31,1.18,1.16,.27,.076,.13,null,0,0,s*.34)
   link(root,[s*.08,1.31,1.25],[s*.81,1.64,.91],.19,rim)
   link(root,[s*.47,1.47,.41],[s*1.22,2.08,.07],.32,body)
   link(root,[s*1.14,1.98,.11],[s*(ice?1.84:1.21),ice?2.37:3.35,-.44],.24,rim,true)
   for(let j=0;j<4;j++){
    const x=.18+j*.34
    link(root,[s*x,.56,.62],[s*(x+.34),.12+j*.06,.79],.21,j%2?body:rim,true)
   }
   const arm=joint(s*1.37,.54,0,s,'arm')
   facet(arm,s*.32,.14,0,.88,.77,.86,body)
   for(let j=0;j<5;j++){
    const h=spirit?1.45:1
    link(arm,[s*(.23+.13*j),.24,-.17*j],[s*(.66+j*.4)*h,1.25+.52*sin(j),-.26*j],.26,j%2?rim:body,true)
   }
   if(spirit){
    for(let j=0;j<6;j++)facet(arm,s*(1.01+j*.46),.3+j*.11,-j*.26,.37,1.74-j*.17,.24,j%2?rim:body,0,0,-s*.54,2)
    continue
   }
   link(arm,[s*.43,0,0],[s*1.13,-1,-.03],.54,dark)
   facet(arm,s*1.03,-1.2,.36,.73,.83,.79,body,-.37,.22,0,3)
   facet(arm,s*.89,-1.33,.74,.74,.52,.58,null)
   for(let j=0;j<4;j++)facet(arm,s*(.43+j*.27),-1.49,1.08,.22,.45,.36,j%2?dark:body,-.33,0,0,3)
   const leg=joint(s*.55,-1.05,0,s,'foot')
   facet(leg,s*.16,-.36,0,.58,.84,.51,dark)
   facet(leg,s*.24,-.88,.14,.55,.58,.69,body)
   facet(leg,s*.26,ice?-1.27:-1.62,.29,.59,.31,.85,body,0,0,0,3)
   for(let j=0;j<3;j++){
    const x=s*(.58+.32*j)
    link(arm,[x,-1.37,1.29],[x,-1.98,1.47],.084,rim,true)
    link(arm,[s*.73,-.99+.16*j,.9],[s*1.62,-1.03+.16*j,.78],.053,j===1?null:rim)
   }
   if(!ice)for(let j=0;j<6;j++){
    link(root,[s*(1+j*.18),.28,-.44],[s*(3.35+j*.34),3.87-j*.57,-1.56],.39,j%2?body:dark,true)
    link(root,[s*(1+j*.18),.31,-.45],[s*(3.32+j*.34),3.61-j*.57,-1.57],.19,null,true)
   }
  }
  if(spirit){
   const ring=joint(0,.3,-.8,1,'wheel')
   for(let i=0;i<14;i++){
    const a=PI*i/7
    facet(ring,sin(a)*2.8,cos(a)*2.8,0,.23,.66,.28,i%2?null:rim,0,0,-a,2)
   }
  }
 }
 const surfaces=[]
 for(const [p,materials] of groups)for(const [mat,geos] of materials){
  const part=new T.Mesh(mergeGeometries(geos),mat)
  surfaces.push(part)
  part.castShadow=mat!==glow;part.receiveShadow=true;p.add(part)
  for(const g of geos)g.dispose()
 }
 const aura=new T.Sprite(new T.SpriteMaterial({map:puff,color,transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false}))
 aura.scale.setScalar(zone===0?1.86:3.5);aura.position.set(0,0,zone<2?1.86:1.28);root.add(aura)
 const shade=new T.Mesh(new T.PlaneGeometry(7,5),new T.MeshBasicMaterial({map:puff,transparent:true,color:0x060814,depthWrite:false,opacity:.96}))
 shade.rotation.x=-PI/2;parent.add(shade)
 const animate=(a,p,scale)=>{
  const {x,y,z}=a.core,t=a.time
  root.position.set(x,y,z);root.scale.setScalar(scale)
  shade.position.set(x,.035,z);shade.scale.setScalar(scale)
  root.rotation.y=Math.atan2(p.x-x,p.z-z)
  // Wind up before the first warning lands, follow through and recover.
  const beat=a.marks.find(m=>m.t-m.delay<.46),u=beat?beat.t-beat.delay:2
  const wind=u<0?Math.max(0,1+u/.68)**.6:0
  const slam=u>=0&&u<.46?(1-u/.46)**2:0
  const charge=wind>.32
  root.rotation.x=(zone===0?0:.045*sin(t*3))-.17*wind+.32*slam
  root.position.y+=zone===2?.69*wind-.26*slam:zone===3?.28*wind-.56*slam:zone===0?-.45*wind+.29*slam:.12*wind-.15*slam
  glow.color.copy(c).multiplyScalar((zone<2?2.5:3.65)*(1+wind*.78))
  skin.emissive.copy(c).multiplyScalar(a.flash*2.19)
  for(const {m,phase,type,y} of limbs){
   const s=sin(t*3+phase)
   if(type==='collar'){
    m.position.x=.047*phase*sin(1.91*t+.24*phase)
    m.rotation.z=.13*cos(1.91*t+.24*phase)
   }
   if(type==='maw'){
    m.position.x=.35*sin(1.91*t+1.58)
    m.position.z=.18+.12*sin(t*2)+(charge?.48:0)
    m.rotation.x=.12+.13*cos(t*2)
    m.rotation.z=.23*sin(t*2)
   }
   if(type==='jaw')m.rotation.set(.08+.15*sin(t*4)+(charge?-.6:0),0,-phase,'ZXY')
   if(type==='leg')m.rotation.x=.21*sin(7*t+phase)
   if(type==='arm'||type==='claw'){
    m.rotation.x=.17*s-.14-wind*(zone===3?1.72:.83)+slam*.61
    m.rotation.z=phase*(.11*s+.06+wind*.45)
    m.rotation.y=type==='claw'?phase*(.34*wind-.83*slam):phase*slam*.28
   }
   if(type==='wheel')m.rotation.z=t*.53+wind*.35
   if(type==='foot')m.position.y=y+.12*s
  }
 }
 animate.surfaces=surfaces
 return animate
}
