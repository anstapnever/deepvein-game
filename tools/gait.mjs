import {browser} from './machine.mjs'
import sharp from 'sharp'
const b=await browser(),p=await b.newPage({viewport:{width:960,height:600}})
p.on('pageerror',e=>console.log(e.message))
try{
 await p.goto('http://127.0.0.1:5173/?cave&capture&noaa')
 await p.waitForFunction(()=>window.deep?.frame,undefined,{timeout:40000})
 const tiles=[]
 for(const [row,mode] of ['Walk','Run','Side'].entries()){
 let data=await p.evaluate(async({mode})=>{
  const {key,player,actions,pose,frame}=deep
  const run=mode!=='Walk'
  const act=run?actions.Run:actions.Walk
  const bones=[]
  player.traverse(o=>{if(o.isBone&&/Hips|LeftFoot$|RightFoot$/.test(o.name))bones.push(o)})
  key.clear()
  key.add(mode==='Side'?'KeyD':'KeyW')
  if(run)key.add('ShiftLeft')
  const steps=act.getClip().duration/(run?2:1)
  const part=[]
  for(let i=-30;i<6;i++){
   pose(-2,9,.02,-.26,2.53)
   act.time=(i<0?0:i*steps/6)
   await new Promise(requestAnimationFrame)
   frame(i+35)
   if(i<0)continue
   part.push({pic:document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1],bones:bones.map(o=>[o.name,...player.worldToLocal(o.getWorldPosition(o.position.clone())).toArray().map(v=>Math.round(v*100))])})
  }
  return {part,d:act.getClip().duration}
 },{mode})
 console.log(mode,data.d,JSON.stringify(data.part.map(x=>x.bones.map(z=>z.slice(1)))))
 for(const [i,v] of data.part.entries())tiles.push({left:i*255,top:row*475,input:await sharp(Buffer.from(v.pic,'base64')).extract({top:125,left:244,width:255,height:475}).png().toBuffer()})
 }
 await sharp({create:{width:1530,height:1425,channels:3,background:'black'}}).composite(tiles).resize(1530).toFile('temp/stride-check.jpg')
 await sharp('temp/stride-check.jpg').resize(1040).toFile('temp/gait.jpg')
}finally{await b.close()}
