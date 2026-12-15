import * as T from 'three/webgpu'
import {liftSign} from './liftSign.js'
import {texture,uv,vec3,time,positionWorld as P} from 'three/tsl'

// Coordinates are in metres. The station is on the south bank, behind the arrival shot.
export function pumpworks({zone=1,V,put,mesh,std,basic,batch,box,pipeLine,halo,lamp,light,ground,rnd,solids,scene,solidsGroup,drywood,steel,black,brass,glass,enamel,wall,stone,track,puff}){
 const {sin,cos,PI}=Math
 const stations=[],rects=[]
 const teak=std({color:0xe0a161,map:stone[0],normalMap:stone[1],roughness:.65})
 const oxide=std({color:0xcb6031,metalness:.36,map:wall[0],roughness:.59})
 const rim=std({color:0xc99959,metalness:.42,roughness:.31})
 const blue=basic(0x5df8ed,2)
 const lantern=basic(0xffb24a,5)
 const pipe=(m,a,b,r)=>pipeLine(m,V(...a),V(...b),r)
 function board(text,x,y,z,w){
  const c=document.createElement('canvas');c.width=768;c.height=160
  const a=c.getContext('2d')
  a.fillStyle='#09262a';a.fillRect(0,0,768,160)
  a.strokeStyle='#c89358';a.lineWidth=4;a.strokeRect(8,8,752,144)
  a.fillStyle='#ffe2ac';a.font='bold 81px Georgia';a.textAlign='center';a.textBaseline='middle';a.fillText(text,384,87,700)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const o=mesh(new T.PlaneGeometry(w,.68),new T.MeshBasicMaterial({map}),x,y,z)
  o.rotation.y=PI
 }
 for(const [x,name,kind] of [[-4.8,'OUTFITTER','shop'],[0,'LIFT','lift'],[4.8,'ORE EXCHANGE','sell']]){
  stations.push({x,z:kind==='lift'?11.96:12.3,kind,side:-1})
  rects.push([x,13.85,2.07,1.24])
  for(const d of [-1,1]){
   box(teak,x+2*d,2.02,13,.24,4.2,.24)
   box(steel,x+2*d,1.02,13,.28,.45,.29)
   box(teak,x+1.54*d,3.24,13,.16,1.46,.15,-d*.74)
   lamp(x+1.62*d,3,12.79)
  }
  box(teak,x,3.76,13.35,4.72,.25,2.37)
  box(black,x,2,14.6,4,4,.22)
  if(kind==='lift')mesh(new T.PlaneGeometry(4.18,1.045),liftSign(zone),x,3.7,12.1).rotation.y=PI
  else board(name,x,3.62,12.13,3.79)
  if(kind==='lift'){
   for(let i=-7;i<=7;i++)box(i%3?steel:brass,x+i*.229,2,13.69,.04,3.28,.1)
   for(const y of [.72,1.7,3.02])box(oxide,x,y,13.7,3.36,.11,.17)
   box(blue,x,3.22,13.56,1.43,.043,.083)
  }else{
   box(teak,x,1,13.1,3.76,1.05,.77)
   box(brass,x,1.53,13.12,3.82,.077,.84)
   for(let j=0;j<3;j++){
    box(teak,x,1.67+j*.57,14,3.42,.1,.49)
    for(let k=0;k<7;k++)box([enamel,oxide,brass][(j+k)%3],x-1.36+k*.45,1.86+j*.57,14,.39,rnd(.17,.38),.32)
   }
  }
  light(0xff9943,21,6,x,2.72,12.61)
 }
 // Brass job board at the exchange end of the platform.
 const bx=zone===2?-7.72:8.04,bz=zone===2?11.19:12.18
 for(const s of [-1,1])box(teak,bx+s*.98,1.69,bz,.14,3.33,.15)
 box(teak,bx,2.02,bz,2.15,1.98,.19)
 box(oxide,bx,3.16,bz,2.48,.14,.76)
 board('CONTRACTS',bx,2.69,bz-.12,2.12)
 const paper=std({color:0xe0b888,roughness:.94})
 for(let i=-1;i<2;i++){
  box(paper,bx+.62*i,1.82,bz-.12,.5,.74,.02,.068*i)
  for(let j=0;j<4;j++)box(black,bx+.62*i,1.99-.11*j,bz-.14,.3,.02,.01)
 }
 lamp(bx,3.46,bz-.34)
 rects.push([bx,bz,1.14,.16])
 stations.push({kind:'orders',x:bx,z:bz-.42,side:-1})

 if(zone>1)return {stations,rects}
 // Working overshot wheel. Two iron tyres, a brass hub and crossed timber spokes.
 const wx=-5.23,wz=-6.57,wy=4.09,r=4.22
 const rotor=put(new T.Group(),wx,wy,wz)
 const buckets=new Map()
 function part(geo,m,x,y,z,a=0){
  const o=new T.Object3D()
  o.position.set(x,y,z);o.rotation.z=a;o.updateMatrix()
  if(!buckets.has(m))buckets.set(m,[])
  buckets.get(m).push(geo.clone().applyMatrix4(o.matrix))
 }
 for(const s of [-1,1]){
  for(const [radius,size,m] of [[r,.116,oxide],[r-.46,.098,teak],[r-.61,.045,rim],[1.03,.16,oxide],[.72,.084,rim]]){
   part(new T.TorusGeometry(radius,size,9,72),m,0,0,.79*s)
  }
  for(let i=0;i<14;i++){
   const a=i*PI/7
   part(new T.BoxGeometry(.235,3.49,.2),teak,2.18*cos(a),2.18*sin(a),.74*s,a-PI/2)
   for(const d of [1,3.73,4.21])part(new T.CylinderGeometry(.076,.077,.13,7).rotateX(PI/2),brass,cos(a)*d,sin(a)*d,.934*s)
  }
 }
 for(let i=0;i<42;i++){
  const a=i*PI/21
  part(new T.BoxGeometry(.17,.67,1.67),i%3?teak:drywood,3.99*cos(a),3.99*sin(a),0,a-1.19)
 }
 for(const [radius,depth,m] of [[.54,2.04,steel],[.4,2.23,rim],[.23,3.8,black]]){
  part(new T.CylinderGeometry(radius,radius,depth,24).rotateX(PI/2),m,0,0,0)
 }
 for(const [m,parts] of buckets){
  const o=mesh(mergeGeometries(parts),m,0,0,0,rotor)
  o.receiveShadow=o.castShadow=true
 }
 rects.push([wx,wz,4.36,1.16])
 for(const d of [-1,1])for(const sign of [-1,1]){
  const x=wx+sign*1.42,z=wz+d*1.45
  pipe(teak,[x,-.8,z],[wx,wy,z],.21)
  pipe(steel,[x,-.6,z],[x,.74,z],.33)
  solids.push([x,z,.38])
 }
 for(const d of [-1,1])box(oxide,wx,wy-.32,wz+d*1.44,2.05,.29,.49)
 // The feed channel disappears into an overhead tunnel at the far end.
 for(let i=0;i<14;i++){
  box(teak,-10.45,8.08,wz-i*.86,2,.16,.82)
  for(const s of [-1,1])box(oxide,-10.45+s,8.36,wz-i*.86,.12,.69,.88)
 }
 for(const x of [-11.45,-9.45])for(const z of [-8.2,-12,-16]){
  box(teak,x,4,z,.31,8.7,.34)
  box(steel,x,2,z,.38,.55,.39)
  solids.push([x,z,.22])
 }
 function chute(x,z,w,h){
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const v=uv().y.add(time.mul(.59))
  const f=texture(stone[2],vec2(uv().x.mul(2.8),v.mul(.67))).r
  const g=texture(wall[1],vec2(uv().x.mul(1.2),v.mul(.19))).r
  const broken=texture(stone[1],vec2(uv().x.mul(1.4),v.mul(.31))).r
  m.colorNode=vec3(.19,.87,1.1).mul(f.mul(1.7).mul(broken.add(.33)))
  m.positionNode=positionLocal.add(vec3(uv().y.oneMinus().mul(.33).mul(uv().x.mul(14).add(time).sin()),0,uv().y.oneMinus().pow(.5).mul(.84)))
  m.opacityNode=f.mul(g).mul(2.65).add(.025).mul(uv().x.mul(3.14159).sin().pow(.58))
  const fall=mesh(new T.PlaneGeometry(w,h),m,x,h/2,z)
  fall.rotation.x=0
  for(let i=0;i<9;i++)halo(x+rnd(-w*.5,w*.5),rnd(.17,.57),z+.8+rnd(-.34,.34),rnd(1,2.54),0x87fffc,.26)
 }
 // Stone spillway and the broken head of the two overhead channels.
 for(let j=0;j<13;j++){
  const x=12.89+j*.67
  box(oxide,x,15.16,-9.56,.78,.24,2.76)
  for(const sign of [-1,1])box(steel,x,15.47,-9.56+sign*1.37,.77,.84,.15)
  if(j%4===0)pipe(teak,[x,7,-9.56],[x,15.04,-9.56],.28)
 }
 for(const [x,y,z,w] of [[-10.4,8.49,-6.21,2.3],[12.89,15.57,-8.99,2.9]]){
  box(oxide,x,y,z,w,.65,.68)
  for(let j=-3;j<=3;j++)box(brass,x+.26*j,y-.27,z+.37,.11,.19,.066)
  for(const side of [-1,1])box(steel,x+side*(w-.28)/2,y-.32,z,.22,1.12,.94)
 }
 chute(-10.36,-5.94,2.06,8.32)
 chute(-9.43,-6.23,1.31,8.23)
 chute(12.89,-8.77,2.38,15.29)
 for(const [x,z] of [[-10.4,-5.7],[12.9,-8.76]]){
  light(0x47f8ff,38,8,x,1.02,z)
  for(let i=0;i<5;i++)halo(x,.29+i*.37,z,3,0x57f7ec,.13)
 }
 // Suspended walkways and parallel pipe runs.
 function frame(x,z,w,y){
  for(const s of [-1,1]){
   const X=x+s*w/2
   box(teak,X,y*.5-.21,z,.285,y+1.57,.32)
   box(teak,X-s*.69,y-.65,z,.23,2.1,.225,s*.78)
   for(const Y of [.37,1.17,y-1.5,y])box(steel,X,Y,z,.34,.215,.37)
   solids.push([X,z,.21])
  }
  box(teak,x,y,z,w+.93,.38,.39)
  lamp(x,y-.72,z)
 }
 for(const z of [9.4,4.8,.2,-4,-9])frame(-10.7,z,3.94,4.3)
 for(const z of [7.7,2.7,-2.3,-7.3])frame(10.43,z,4.74,5.29)
 for(let j=0;j<2;j++){
  const x=8.15+j*.47,y=4.77+j*.36
  pipe(j?oxide:steel,[x,y,15],[x,y,-19],.215)
  for(let k=-17;k<15;k+=1.7)pipe(brass,[x,y,k],[x,y,k+.076],.264)
 }
 for(let i=-8;i<=8;i++){
  const x=i*.89,z=-11.4
  box(teak,x,5.25,z,.84,.21,2.51)
  for(const d of [-1,1]){
   box(steel,x,5.86,z+d*1.12,.049,1.34,.055)
   box(oxide,x,6.53,z+d*1.12,.94,.046,.045)
  }
  if(i%4===0){box(teak,x,2.61,z,.32,5.37,.31);solids.push([x,z,.22]);lamp(x,4.55,z+.83)}
 }
 const garland=(a,b,sag,count)=>{
  let prev
  for(let i=0;i<=count;i++){
   const t=i/count,v=V(...a).lerp(V(...b),t)
   v.y-=sag*sin(PI*t)
   if(prev)pipeLine(black,prev,v,.022)
   if(i%2===1){
    pipeLine(brass,v,v.clone().add(V(0,-.22,0)),.021)
    mesh(new T.SphereGeometry(.109,9,7),lantern,v.x,v.y-.23,v.z,solidsGroup)
    halo(v.x,v.y-.23,v.z,1.37,0xff942c,.61)
   }
   prev=v
  }
 }
 garland([-16,9,1.6],[15,8,1.4],3.35,36)
 // Above the wheel but below the arena, including the high anchor points.
 garland([-12,10.24,-7.1],[15,10.08,-9.2],.89,26)
 garland([-16,7,8],[15,8,8.3],2.23,28)
 garland([8.6,6,10],[-11,10,-5.9],2.1,24)
 for(const [x,y,z] of [[-7.4,4.7,-4.7],[7,4.3,1.4],[-9,3.2,6.7],[3,4.4,-10]]){
  light(0xff8c31,49,10,x,y,z)
 }
 for(let i=0;i<19;i++){
  const a=i*2.4,x=cos(a)*17.8,z=sin(a)*17.8
  const h=rnd(6,14)
  pipe(steel,[x,0,z],[x,h,z],.22)
  for(let y=1;y<h;y+=2.7)pipe(oxide,[x,y,z],[x,y+.21,z],.29)
  lamp(x*.95,h-.72,z*.95)
  pipe(teak,[x,h,z],[x*.93,h,z*.93],.13)
 }
 const spray=batch(new T.OctahedronGeometry(1),basic(0x82e9ef,1.97),Array.from({length:210},()=>[0,0,0,0,0,0,0,0,0]))
 spray.frustumCulled=false
 const pt=new T.Object3D()
 function animate(t){
  rotor.rotation.z=t*.19
  for(let i=0;i<210;i++){
   const f=(t*(.95+.22*sin(i))+i*.618)%1
   const x=i%2?-10.3:12.9,z=i%2?-5.91:-8.76
   pt.position.set(x+sin(i*48.95)*(.63+f),.07+f*(1-f)*(1.7+sin(i)*1.3),z+.77+f*cos(i*.79)*1.32)
   pt.scale.setScalar(.008+.018*(1-f))
   pt.updateMatrix();spray.setMatrixAt(i,pt.matrix)
  }
  spray.instanceMatrix.needsUpdate=true
 }
 return {stations,rects,animate}
}
import {vec2,positionLocal} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
