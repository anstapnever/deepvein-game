import {browser} from './machine.mjs'
import sharp from 'sharp'
const b=await browser(),p=await b.newPage({viewport:{width:660,height:660}})
p.on('pageerror',e=>console.log(e.message))
try{
 await p.goto('http://127.0.0.1:5173/?cave&capture&noaa')
 await p.waitForFunction(()=>window.deep?.frame)
 const pics=await p.evaluate(async()=>{
 const {player,camera,frame,pose}=deep,grip=player.getObjectByName('PickGrip')
 pose(-2,8,0,-.28,2.82)
 const result=[]
 let current=0
 const set=camera.rotation.set.bind(camera.rotation)
 camera.rotation.set=(...args)=>{
  const g=grip.getWorldPosition(player.position.clone())
  const a=current*Math.PI/2
  camera.position.set(g.x+.39*Math.cos(a),g.y+.06,g.z+.39*Math.sin(a))
  camera.lookAt(g);return camera.rotation
 }
 for(;current<3;current++){
 await new Promise(requestAnimationFrame);frame(current)
 result.push(document.querySelector('canvas').toDataURL('image/jpeg',.97).split(',')[1])}
 return result
 })
 const tiles=[]
 for(let i=0;i<pics.length;i++)tiles.push({left:i*370,top:0,input:await sharp(Buffer.from(pics[i],'base64')).resize(370).png().toBuffer()})
 await sharp({create:{width:1110,height:370,channels:3,background:'black'}}).composite(tiles).toFile('temp/grip.png')
}finally{await b.close()}
