import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const dir='deliverables/'
fs.mkdirSync(dir,{recursive:true})
import {preview} from 'vite'
const host=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
p.on('pageerror',e=>console.log(e.stack?.slice(0,550)))
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,300))})
try{
 await p.goto('http://127.0.0.1:4173/'+(process.argv[2]||'?cave'))
 await p.waitForFunction(()=>window.deep?.frames.length>45)
 const shot=async(name)=>{
  const img=await p.screenshot({path:dir+name+'.png'})
  await sharp(img).resize(864).toFile('temp/'+name+'.png')
  console.log(name,await p.evaluate(()=>[deep.player.position.toArray(),deep.state(),deep.info()]))
 }
 const pose=async(...v)=>{
  await p.evaluate(v=>{deep.key.clear();deep.pose(...v)},v)
  await p.waitForTimeout(670)
 }
 await shot('01-vault')
 await pose(-6.46,10.2,.55,.058,1.49)
 await shot('02-diver')
 await pose(2,-1,.08,.52,2.57)
 await shot('03-amethyst')
 await pose(.4,6.35,.23,-.24,2.7)
 await shot('04-lake')
 await pose(-4.62,5.77,-.1,-.244,2.04)
 await p.evaluate(()=>deep.mine(true))
 await p.waitForFunction(()=>deep.state()[0]>0)
 await p.waitForTimeout(57)
 await shot('05-strike')
 await p.evaluate(()=>{deep.mine(false);deep.key.clear()})
 await pose(-3.15,11.86,.17,-.066,3.42)
 await p.evaluate(()=>{deep.key.add('ShiftLeft');deep.key.add('KeyW')})
 await p.waitForTimeout(378)
 await shot('06-run')
}finally{await b.close();await host.close()}
