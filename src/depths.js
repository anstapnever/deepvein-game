import * as T from 'three/webgpu'
import {time,positionWorld as P,texture,vec2,vec3} from 'three/tsl'

export function depths({zone,scene,V,box,mesh,std,basic,batch,light,halo,pipeLine,lamp,steel,brass,black,stone,wall,rnd,solids,ground,ice}){
 const {sin,cos,PI}=Math
 const outcrops=[]
 // A ribbed sheet bends back over the lip and widens at the foot.
 function curtain(x,z,h,w,mat,seed){
  const g=new T.PlaneGeometry(1,1,90,32),v=g.attributes.position
  for(let i=0;i<v.count;i++){
   const t=.5+v.getY(i),s=v.getX(i)*2
   const lip=Math.pow(t,11),base=(1-t)**5
   const fold=.14*sin(s*14+seed+t*.9)+.076*sin(s*37+t*2)+.067*sin(65*s-t*2.4)
   const side=w*s*(1+.34*base+.12*sin(t*3+seed))+.24*sin(t*4+seed)
   v.setXYZ(i,side,h*t-.49+lip*.36*sin(s*3),fold+base*(1.4+.38*sin(seed+s*6))-lip*2.61-.38*s*s)
  }
  g.computeVertexNormals()
  mat.side=T.DoubleSide
  mesh(g,mat,x,0,z)
 }
 const ledge=(x,z,h)=>{
  for(let j=0;j<7;j++){
   outcrops.push([x+(j-3)*1.07,h*.42,z-1.68-rnd(.6,1.34),rnd(1.1,2.4),h*.69,rnd(2.7,3.4),-.08,.14,.032*j])
  }
  for(let j=0;j<22;j++){
   const dx=rnd(-3.3,3.3),dz=rnd(-3.1,0)
   const y=j<10?h+rnd(-.34,.41):rnd(0,h)
   outcrops.push([x+dx,y,z+dz-(j>=10?2:0),rnd(1,2.9),rnd(.88,2.2),rnd(1.9,3.85),rnd(-.22,.21),rnd(-.22,.25),rnd(-.28,.22)])
  }
 }
 const cold=zone===3,steam=[],flake=new T.Object3D()
 const n=350
 const points=batch(new T.OctahedronGeometry(1),basic(cold?0xc4f7ff:0xff6314,cold?1.74:6),Array.from({length:n},()=>[0,0,0,0,0,0,0,0,0]))
 points.frustumCulled=false
 if(cold){
  const blue=new T.MeshPhysicalNodeMaterial({clearcoat:.87,roughness:.14,metalness:.12})
  const salt=texture(stone[2],vec2(P.x.mul(.34).add(P.z.mul(.23)),P.y.mul(.021))).r
  const thread=P.x.mul(38).add(P.z.mul(31)).add(P.y.mul(1.09)).add(salt.mul(2)).sin().abs().pow(9)
  const striation=texture(wall[2],vec2(P.x.mul(.84),P.y.mul(.045))).r
  blue.colorNode=vec3(.064,.32,.61).add(vec3(.23,.57,.73).mul(salt))
  blue.emissiveNode=vec3(.006,.064,.122).mul(salt.add(striation).pow(3)).add(vec3(.052,.111,.19).mul(thread))
  const icicles=[],pillars=[]
  for(let i=0;i<520;i++){
   const a=i*2.39996,r=rnd(4.6,17),s=rnd(.07,.39)
   icicles.push([r*cos(a),rnd(13,17),r*sin(a),s,s*rnd(4,21),s,rnd(-.14,.14),a,PI])
  }
  for(const [x,z,h] of [[-6,-10,13],[1,-13,17],[9,-11,11],[-14,-3,9]]){
   ledge(x,z-2.34,h)
   curtain(x,z,h,2.68,blue,x)
   for(let j=0;j<38;j++){
    const a=j*2.4,r=rnd(.03,2.45),height=h*rnd(.086,.35),s=rnd(.25,.69)
    pillars.push([x+r*cos(a),height*.5-.2,z+r*sin(a),s,height,s,rnd(-.17,.02),a,rnd(-.15,.15)])
    icicles.push([x+cos(a)*2.63,h-1.5-height*.46,z+.26*sin(a)-.68,s*.35,height*1.17,s*.35,.07,a,PI])
   }
   solids.push([x,z,2.04]);light(0x66eaff,15,11,x,3.4,z+2.62)
   halo(x,2,z+1.97,7,0x40daff,.23)
  }
  batch(new T.CylinderGeometry(.73,1,1,7),blue,pillars)
  batch(new T.ConeGeometry(1,1,6),ice,icicles)
  for(const [x,z] of [[-5.5,5],[6,2.7],[-4,-3],[8,-4],[-10,2]]){
   const y=ground(x,z)
   box(steel,x,y+.89,z,.17,2.2,.17)
   box(brass,x+.31,y+2.02,z,.88,.15,.14)
   lamp(x+.55,y+1.45,z)
   light(0xff923a,20,5,x+.55,y+1.43,z)
   solids.push([x,z,.19])
  }
  for(let j=0;j<4;j++)steam.push(halo(0,-8,0,.2,0xd6fbff,0))
 }else{
  const basalt=std({color:0x413c5f,map:wall[0],normalMap:wall[1],roughness:.71})
  const columns=[]
  for(let i=0;i<460;i++){
   const a=i*2.39996,r=rnd(16.9,19.8),h=3+12*(.5+.5*sin(4*a))**3+rnd(.1,3.7),w=rnd(.32,1.05)
   if(sin(a)>.77)continue
   if(sin(a)<-.45&&r<17.72)continue
   columns.push([r*cos(a),h/2-.24,r*sin(a),w,h,w,.025,a,.033])
  }
  batch(new T.CylinderGeometry(.86,1,1,6),basalt,columns)
  const hot=basic(0xff4b0a,4.68)
  for(const side of [-1,1]){
   for(const x of [-10,0,10]){
    const z=side*(4.5+1.13*sin(.36*x))
    for(let i=-9;i<=9;i++){
     box(steel,x,.838,z+i*.265,3.14,.166,.25)
     if(i%3===0)box(brass,x,.928,z+i*.265,3.16,.015,.055)
    }
    for(const s of [-1,1]){
     for(const offset of [-2.1,0,2.1]){
      box(black,x+1.53*s,1.33,z+offset,.16,1.09,.16)
      box(hot,x+1.53*s,1.8,z+offset,.18,.094,.18)
     }
     box(steel,x+1.53*s,1.96,z,.119,.12,4.51)
     box(black,x+1.53*s,1.36,z,.13,.08,4.51)
    }
    light(0xff4809,46,7,x+2.7,1.43,z)
   }
  }
  const flow=new T.MeshStandardNodeMaterial({roughness:.42})
  const cascade=texture(stone[2],vec2(P.x.mul(.68),P.y.mul(.055).add(time.mul(.31)))).r
  flow.emissiveNode=vec3(.36,.006,.001).add(vec3(2.85,.38,.023).mul(cascade.pow(4))).add(vec3(.91,.22,.006).mul(P.x.mul(8).add(cascade.mul(5)).sin().abs().pow(7)))
  light(0x496bfc,260,22,-2,9,-9)
  for(const [x,z,h] of [[-10.6,-10.45,11.8],[-6.4,-13,8],[4,-13.21,14],[11,-10.34,6]]){
   curtain(x,z+.76,h,1.42,flow,x)
   for(let j=0;j<32;j++){
    const a=j*2.41,r=rnd(.42,2.08)
    outcrops.push([x+r*cos(a),.6,z+r*sin(a),.41,.3,.38,a,.5,j])
   }
   ledge(x,z-1.64,h+.33)
   halo(x,h-.22,z-.56,3.84,0xff6713,.63)
   light(0xff4511,38,10,x,1.65,z+1.5);halo(x,1.26,z+1.21,5,0xff4b0e,.52)
   solids.push([x,z,1.33])
  }
 }
 const bank=std({map:wall[0],normalMap:wall[1],roughness:.58,color:cold?0x8bbcd8:0x564965})
 batch(new T.DodecahedronGeometry(1,1),bank,outcrops)
 return (t,head,dir)=>{
  for(let i=0;i<n;i++){
   const f=(i*.618+t*(cold?.09:.17+.06*sin(i)))%1
   const x=sin(i*14.77)*15+sin(t*1.8+i)*.37
   flake.position.set(x,cold?(1-f)*13:f*5,cold?cos(i*37.2)*13:(i%2?1:-1)*(4.5+1.13*sin(.36*x))+sin(i+t)*.65)
   const s=.019*(.55+.45*sin(37*i))*sin(f*PI)
   flake.scale.set(s,s*(cold?1:2.48),s);flake.updateMatrix()
   points.setMatrixAt(i,flake.matrix)
  }
  points.instanceMatrix.needsUpdate=true
  steam.forEach((o,i)=>{
   const k=(t*.47+i*.059)%1
   o.position.copy(head).addScaledVector(dir,.18+k*.61);o.position.y+=k*.27-.23
   o.scale.setScalar(.21+k*.58)
   o.material.opacity=k<.61?.28*sin(PI*k/.61):0
  })
 }
}
