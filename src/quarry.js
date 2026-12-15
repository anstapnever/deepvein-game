import * as T from 'three/webgpu'
import {liftSign} from './liftSign.js'


// Layout kit for the playable station. Dimensions in metres, +Z towards the yard.
export function outpost({V,put,mesh,std,basic,batch,box,pipeLine,halo,lamp,light,ground,rnd,solids,scene,solidsGroup,drywood,steel,black,brass,glass,enamel,wall,stone,track,puff}){
 const {sin,cos,PI}=Math
 const wood=std({map:stone[0],normalMap:stone[1],color:0xe49d68,roughness:.9})
 const red=std({map:wall[0],color:0xd34324,roughness:.73})
 const zinc=std({color:0x43616a,roughness:.46,metalness:.51,map:stone[0]})
 const trim=std({color:0xeab86b,map:wall[0]})
 const windowPane=basic(0xffb157,1.61)
 const rects=[],stations=[]
 function sign(label,x,y,z,w,h){
  const c=document.createElement('canvas');c.width=1024;c.height=192
  const ctx=c.getContext('2d')
  ctx.fillStyle='#102d31';ctx.fillRect(0,0,1024,192)
  ctx.strokeStyle='#cd944f';ctx.lineWidth=5;ctx.strokeRect(10,10,1004,172)
  ctx.fillStyle='#ffe4ac';ctx.font='bold 105px Georgia';ctx.letterSpacing='8px';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(label,512,102,930)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
 }
 function shed(x,z,w,h,label,kind,roof){
  const front=z+2.5,top=h+.32
  rects.push([x,z,w*.5,2.5])
  stations.push({kind,label,x,z:front+.6})
  for(let i=0;i<h/.27;i++){
   const y=.15+i*.27
   box(i%3===0?drywood:wood,x,y,z,w,.258,4.96)
  }
  for(const s of [-1,1]){
   const X=x+s*(w/2-.12)
   for(const t of [-1,1]){
    box(drywood,X,h*.5,z+t*2.47,.26,h+.33,.26)
    box(steel,X,.52,z+t*2.47,.28,.39,.28)
   }
   for(let i=0;i<9;i++){
    const o=box(roof,x+s*(w*.25+.18),h+.757,z+(i-4)*.644,w*.5+.65,.136,.686,-s*.34)
    o.position.y+=rnd(-.018,.018)
    box(steel,x+s*(w*.25+.18),h+.841,z+(i-4)*.644+.31,w*.5+.65,.09,.044,-s*.34)
   }
   box(trim,x+s*(w*.25+.18),h+.77,front+.42,w*.5+.65,.21,.18,-s*.34)
   box(drywood,x+s*w*.45,1.75,front+1.1,.175,3.59,.175)
   solids.push([x+s*w*.45,front+1.1,.13])
   box(wood,x+s*(w*.45-.34),3.06,front+1.1,.14,1.05,.14,-s*.85)
   lamp(x+s*w*.35,2.65,front+.85)
   const wx=x+s*w*.32
   box(black,wx,1.95,front,w*.207,1.58,.15)
   for(const a of [-1,1])for(const b of [-1,1])box(windowPane,wx+a*w*.046,1.92+b*.335,front+.087,w*.08,.596,.045)
   box(trim,wx,1.171,front+.14,w*.23,.095,.28)
   box(black,wx,1.88,front+.12,w*.21,.056,.046)
  }
  for(let i=0;i<6;i++)box(drywood,x,h+.12+i*.21,z,Math.max(.2,w-i*.8),.196,5)
  box(black,x,h+.88+w*.092,z,.22,.24,5.96)
  box(wood,x,3.46,front+1.1,w+.23,.24,.21)
  box(zinc,x,3.596,front+.57,w+.45,.14,1.71).rotation.x=.16
  box(black,x,2,front,1.59,2.62,.11)
  for(let k=0;k<4;k++)box(wood,x,2.79+k*.124,front+.097,1.51,.117,.12)
  for(let i=-3;i<=3;i++)box(i%2?enamel:zinc,x+i*.21,1.65,front+.08,.202,2.48,.09)
  for(const y of [.66,2.47])box(brass,x,y,front+.135,1.48,.094,.034)
  box(wood,x,.297,front+.61,w,.12,1.22)
  if(kind==='sell'||kind==='shop'){
   box(enamel,x,.8,front+.45,2.42,.98,.85)
   box(trim,x,1.31,front+.45,2.62,.118,1.02)
   rects.push([x,front+.45,1.21,.46])
   for(let j=-5;j<=5;j++)box(j%3?enamel:zinc,x+j*.211,.795,front+.886,.202,.86,.048)
   for(let d of [-1,1]){
    box(brass,x+d*1.161,.812,front+.921,.078,.97,.069)
    box(wood,x,.837+d*.391,front+.932,2.47,.081,.087)
    for(let j=-4;j<=4;j++)box(brass,x+j*.26,.84+d*.39,front+.99,.028,.031,.049)
   }
   for(let j=0;j<3;j++){
    box(steel,x+j*.38-.77,1.426,front+.66,.31,.15,.25)
    box(brass,x+j*.38-.77,1.521,front+.66,.21,.043,.14)
   }
  }
  sign(label,x,3.46,front+1.443,Math.min(4.5,w*.88),.79)
  light(0xffaa5f,11.5,5,x+w*.28,2.58,front+1.32)
  return top
 }
 shed(-3,-10,7,4.8,'ORE EXCHANGE','sell',red)
 shed(6,-11,4.15,3.6,'OUTFITTER','shop',zinc)
 stations.push({kind:'lift',label:'SHAFT 01',x:-11,z:-7.02})
 rects.push([-11,-10,2.32,2.3])
 function scaffold(x,z,w,d,n){
  for(const t of [-1,1])for(const s of [-1,1]){
   box(drywood,x+s*w/2,n*1.5,z+t*d/2,.29,n*3+.59,.29)
   for(let i=0;i<n;i++){
    const y=i*3+.34
    box(steel,x+s*w/2,y,z+t*d/2,.346,.34,.346)
    box(wood,x,y,z+t*d/2,w+.57,.22,.25)
    box(wood,x+s*w/2,y,z,.25,.22,d+.55)
    if(i||t===-1)pipeLine(wood,V(x+s*w/2,y,z+t*d/2),V(x-s*w/2,y+3,z+t*d/2),.083)
    pipeLine(wood,V(x+s*w/2,y,z+t*d/2),V(x+s*w/2,y+3,z-t*d/2),.083)
   }
  }
  box(steel,x,n*3,z,w+.91,.29,d+.93)
 }
 scaffold(-11,-10,4.51,4.51,5)
 for(const x of [-11.45,-10.55]){
  const wheel=mesh(new T.TorusGeometry(1.72,.14,8,36),steel,x,16.45,-10,solidsGroup);wheel.rotation.y=1.24
  for(let j=0;j<6;j++)pipeLine(brass,V(x,16.45,-10),V(x+.56*sin(j*PI/3),16.45+1.7*cos(j*PI/3),-10-1.61*sin(j*PI/3)),.08)
  pipeLine(black,V(x,18.1,-10),V(x-29,35,-62),.052)
 }
 for(let i=-3;i<=3;i++)box(steel,-11+.43*i,1.67,-7.81,.063,3.05,.12)
 box(black,-11,1.76,-8.09,3.7,3.16,.12)
 mesh(new T.PlaneGeometry(4.68,1.17),liftSign(0),-11,3.73,-7.36)
 lamp(-12.69,2.44,-7.39);lamp(-9.31,2.44,-7.39)
 scaffold(10,-16,3,3,3)
 rects.push([10,-16,1.5,1.5])
 pipeLine(red,V(10,9,-16),V(10,13,-16),2.25)
 for(const y of [9.24,10.25,11.85,12.75])pipeLine(steel,V(10,y,-16),V(10,y+.12,-16),2.3)
 mesh(new T.ConeGeometry(2.58,1.35,22),zinc,10,13.65,-16,solidsGroup)
 for(let i=0;i<5;i++){
  const x=18+i*1.14,z=-16-i*1.44,h=rnd(4,10)
  pipeLine(steel,V(x,0,z),V(x,h,z),.39)
  for(let j=0;j<3;j++)pipeLine(red,V(x,h-j*.73,z),V(x,h-j*.73-.39,z),.405)
 }
 const bx=2.23,bz=-7.16
 for(const d of [-1,1])box(wood,bx+d*.92,1.43,bz,.146,3.15,.146)
 box(drywood,bx,1.91,bz,2.19,1.78,.165)
 box(zinc,bx,3.08,bz,2.53,.14,.79).rotation.x=.16
 sign('CONTRACTS',bx,2.66,bz+.13,2.16,.46)
 const paper=std({color:0xf2c589,map:stone[0]})
 for(let i=-1;i<=1;i++){
  box(paper,bx+i*.61,1.87,bz+.12,.48,.71,.021,i*.1)
  for(let j=0;j<4;j++)box(black,bx+i*.61,2.03-j*.09,bz+.14,.28,.021,.016)
 }
 halo(bx,2.51,bz+.34,1.09,0xffab41,.3)
 rects.push([bx,bz,1.12,.125])
 stations.push({kind:'orders',x:bx,z:bz+.18})
 // Timber gantries and suspension cable festoons.
 for(const [ax,az,bx,bz,h] of [[-16,-6,17,-7,6.7],[-16,-6,-10.65,11,6.7],[17,-7,11,16,6.7],[-10.65,11,-15,19,6.7],[11,16,2,24,6.7]]){
  let prev
  const count=Math.round(Math.hypot(bx-ax,bz-az))
  for(let i=0;i<=count;i++){
   const t=i/count,x=ax+t*(bx-ax),z=az+t*(bz-az),y=h-sin(t*PI)*1.58
   const pt=V(x,y,z)
   if(prev)pipeLine(black,prev,pt,.023)
   if(!i||i===count){
    box(wood,x,h*.5,z,.18,h+.58,.18);solids.push([x,z,.126])
    box(steel,x,h,z,.24,.3,.24)
   }else if(i%2){
    pipeLine(black,pt,V(x,y-.21,z),.021)
    mesh(new T.SphereGeometry(.086,8,6),glass,x,y-.22,z,solidsGroup)
    if(i%4===1)halo(x,y-.22,z,1.04,0xff9a45,.47)
   }
   prev=pt
  }
 }
 for(const [x,z] of [[-16,-7],[-7,-8],[1,-8],[9,-7],[18,-9],[-19,12],[18,6],[-12,16],[9,18]]){
  for(let j=0;j<3;j++){
   const X=x+j%2*1.04,Y=.47+ground(X,z)+Math.floor(j/2)
   box(wood,X,Y,z,.98,.98,.98)
   for(const d of [-1,1]){
    box(drywood,X+.415*d,Y,z,.095,1,1.04)
    box(steel,X,Y+.41*d,z,1.023,.071,1.052)
   }
   box(trim,X,Y,z+.51,.09,1.135,.053,.77)
  }
  rects.push([x+.52,z,1.02,.5])
 }
 // A high conveyor trestle cuts across the skyline behind the town.
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const x=side*(20+i*3.5),z=-24+i*2.45,y=9.5+i*.89
   const A=V(x,y,z),B=V(x+side*3.5,y+.89,z+2.45)
   pipeLine(wood,V(x,0,z),A,.22)
   pipeLine(steel,A,B,.26)
   pipeLine(wood,A,V(B.x,B.y-3,B.z),.103)
   pipeLine(wood,V(x,y-3,z),B,.103)
   pipeLine(steel,A,V(x,y+1.4,z),.036)
   pipeLine(black,V(x,y+1.34,z),V(B.x,B.y+1.34,B.z),.046)
   if(i%2===0)lamp(x,y-.74,z)
  }
 }
 for(const [x,z] of [[-10,22],[13,-17],[-18,1],[16,8],[-19,-14]]){
  for(let i=0;i<4;i++){
   const X=x+i*.99
   box(wood,X,.87+ground(X,z),z,.11,1.97,.14)
   if(i<3)for(const h of [.81,1.42])pipeLine(wood,V(X,ground(X,z)+h,z),V(X+.99,ground(X+.99,z)+h,z),.064)
  }
 }
 // Dry grass clumps between rocks, with a worn path through the centre.
 const blades=[],normals=[],grasses=[]
 for(let i=0;i<24;i++){
  const a=i*2.4,r=rnd(.02,.23),x=r*cos(a),z=r*sin(a),y=rnd(.33,1.15)
  blades.push(x-.031,0,z,x+.031,0,z,x*2.4+.07,y,z*2.4)
  for(let v=0;v<3;v++)normals.push(.48*cos(a),.83,.48*sin(a))
 }
 const tuft=new T.BufferGeometry()
 tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3));tuft.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 for(let i=0;i<510;i++){
  const X=rnd(-24,24),Z=rnd(-20,24)
  if(Math.abs(X-track(Z))<1.21||Math.abs(X+1.5)<2.2||Z<0&&Z>-13&&Math.abs(X)<14)continue
  const size=rnd(.16,.49)
  for(let j=0;j<8;j++){
   const x=X+rnd(-.74,.74),z=Z+rnd(-.74,.74),h=ground(x,z),s=size*rnd(.45,1.4)
   grasses.push([x,h-.052,z,s,s,s,0,rnd(0,6),.15,new T.Color(i%3?0xbf9747:0x82955b).multiplyScalar(rnd(.62,1.4))])
  }
 }
 batch(tuft,std({side:T.DoubleSide,roughness:.78}),grasses).castShadow=true
 // Weathered loading ramps and iron barrels on either side of the trade counter.
 for(const [x,z] of [[-6,-6.1],[.2,-7.1],[8.7,-8.1],[-14.9,-7.6],[-8.12,6.7]]){
  const y=ground(x,z)
  pipeLine(enamel,V(x,y,z),V(x,y+.98,z),.354)
  for(const h of [.02,.26,.76,.95])pipeLine(steel,V(x,y+h,z),V(x,y+h+.034,z),.371)
  pipeLine(brass,V(x+.14,y+.985,z),V(x+.14,y+1.012,z),.074)
  solids.push([x,z,.36])
 }
 for(const [x,z] of [[-3,-7.2],[6,-8.3]]){
  for(let j=0;j<11;j++)box(j%3?wood:drywood,x,.33,z+j*.248,3.28,.113,.233,rnd(-.01,.01))
 }
 // Braces, ladders and signalling cloth make the silhouette legible at a distance.
 for(const [x,z,h] of [[-8.61,-9.8,15],[11.82,-16,9]]){
  for(const s of [-1,1])pipeLine(steel,V(x,0,z+s*.32),V(x,h+1,z+s*.32),.046)
  for(let i=0;i<h/.36;i++)pipeLine(brass,V(x,.36*i,z-.34),V(x,.36*i,z+.34),.032)
 }
 for(const [x,y,z] of [[-13.2,15,-7.8],[11,13,-16],[.4,5.3,-8],[-14,3,-5],[8.1,4,-8.3]]){
  pipeLine(black,V(x,y-2,z),V(x,y+2.1,z),.035)
  const g=new T.PlaneGeometry(2.16,.85,10,3),a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const d=a.getX(i)+1.08
   a.setXYZ(i,d,a.getY(i)-d*.17,sin(d*4)*.19)
  }
  g.computeVertexNormals()
  const flag=std({map:stone[0],color:0xf85b22,side:T.DoubleSide})
  mesh(g,flag,x,y+1.55,z,solidsGroup)
 }
 return {rects,stations}
}
