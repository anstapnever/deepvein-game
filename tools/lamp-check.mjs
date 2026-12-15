import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const label=process.argv[2]||'after'
const dir='deliverables/lamp/'
fs.mkdirSync(dir,{recursive:true})
const b=await browser()
try{
 for(const level of process.argv.slice(3).length?process.argv.slice(3):['lava','ice','crystal']){
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await p.goto('http://127.0.0.1:5173/?tour='+level+'&capture')
  await p.waitForFunction(()=>!!window.deep?.frame,null,{timeout:55000})
  await p.evaluate(()=>deep.detailed)
  for(const [name,idx] of [['entry',0],['ore',1]]){
   const metrics=await p.evaluate(async idx=>{
    const {field,pose,frame,info}=deep,n=field.nodes[0].position
    if(idx)pose(n.x,n.z+2.26,0,-.37,3.31)
    else pose(0,9.16,-.104,.015,3.16)
    for(let j=0;j<42;j++){
     frame(j+42*idx)
     if(j%4===0)await new Promise(requestAnimationFrame)
    }
    return info()
   },idx)
   const file=level+'-'+name+'-'+label
   const png=await p.screenshot({path:dir+file+'.png'})
   await sharp(png).resize(960).toFile('temp/g-'+file+'.jpg')
   const patch=sharp(png).extract({left:709,top:315,width:400,height:395}).greyscale()
   const bytes=await patch.raw().toBuffer()
   console.log(file,metrics,'luma',Math.round(bytes.reduce((a,b)=>a+b,0)/bytes.length),'bright',bytes.filter(x=>x>224).length)
  }
  assert.deepEqual(errors,[]);await p.close()
 }
}finally{await b.close()}
