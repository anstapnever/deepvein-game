import {browser} from './machine.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const b=await browser(),p=await b.newPage({viewport:{width:1080,height:900}})
p.on('pageerror',e=>console.log(e.message))
try{
 await p.goto('http://127.0.0.1:5173/?cave&capture')
 await p.waitForFunction(()=>window.deep?.frame)
 const report=await p.evaluate(async()=>{
 const {frame,player,aim,pose}=deep
 pose(-2,8,0,-.27,2.02)
 const yaw=player.rotation.y
 const grip=player.getObjectByName('PickGrip')
 const result={parent:grip.parent.name,scale:grip.getWorldScale(player.position.clone()).x,samples:[],maxDrift:0}
 let j=0
 for(let i=0;i<=8;i++){
  aim(i*Math.PI/4,-.28)
  for(let k=0;k<11;k++){await new Promise(requestAnimationFrame);frame(++j)}
  result.maxDrift=Math.max(result.maxDrift,Math.abs(yaw-player.rotation.y))
  if(i<8)result.samples.push(document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1])
 }
 return result
 })
 const {samples,...numbers}=report
 console.log(numbers);assert.equal(report.maxDrift,0);assert.match(report.parent,/RightHand$/)
 const images=[]
 for(const [i,v] of samples.entries()){
 const input=await sharp(Buffer.from(v,'base64')).extract({left:0,top:0,width:835,height:900}).resize(390).png().toBuffer()
 images.push({input,left:i%4*390,top:Math.floor(i/4)*421})
 }
 await sharp({create:{width:1560,height:842,channels:3,background:'black'}}).composite(images).toFile('temp/orbit.jpg')
}finally{await b.close()}
