import {browser} from './machine.mjs'
import sharp from 'sharp'
const b=await browser(),p=await b.newPage({viewport:{width:960,height:640}})
p.on('pageerror',e=>console.log(e.message))
try{
 await p.goto('http://127.0.0.1:5173/?quarry&capture&noaa')
 await p.waitForFunction(()=>window.deep?.frame)
 const pics=await p.evaluate(async()=>{
 const {player,camera,frame,pose}=deep,grip=player.getObjectByName('PickGrip')
 pose(-.3,14.76,0,-.26,3.28)
 const result=[]
 camera.rotation.set=()=>{
  camera.position.set(2.22,1.42,14.48)
  camera.lookAt(-.32,1.32,14.21);return camera.rotation
 }
 for(let i=0;i<25;i++)frame(i)
 deep.mine(true)
 for(let i=0;i<26;i++){
 await new Promise(requestAnimationFrame);frame(i+25)
 const v=player.position.clone().set(0,.78,0)
 if(i%2===0){
 const end=grip.localToWorld(v)
 result.push([i,deep.state()[0],end.toArray().map(x=>+x.toFixed(2)),document.querySelector('canvas').toDataURL('image/jpeg',.95).split(',')[1]])}}
 return result
 })
 const tiles=[]
 for(const [i,h,v,buf] of pics.slice(0,12)){
 console.log(i,h,v)
 tiles.push({left:(i/2%4)*320,top:Math.floor(i/8)*213,input:await sharp(Buffer.from(buf,'base64')).resize(320,213).png().toBuffer()})}
 await sharp({create:{width:1280,height:639,channels:3,background:'black'}}).composite(tiles).toFile('temp/swing.png')
}finally{await b.close()}
