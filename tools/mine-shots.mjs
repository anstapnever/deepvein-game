import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const dir='deliverables/mine/'
fs.mkdirSync(dir,{recursive:true})
import {preview} from 'vite'
const host=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
p.on('pageerror',e=>console.log(e.stack?.slice(0,550)))
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,300))})
try{
 await p.goto('http://127.0.0.1:4173/'+(process.argv[2]||'?tour&capture'))
 await p.waitForFunction(()=>window.deep?.frames.length>15)
 await p.waitForFunction(()=>window.deep?.frame)
 await p.evaluate(async()=>{
  await deep.detailed
  let i=0
  window.advance=async n=>{for(let j=0;j<n;j++){await new Promise(requestAnimationFrame);deep.frame(i++)}}
  await advance(24)
 })
 const tick=n=>p.evaluate(n=>advance(n),n)
 const shot=async(name)=>{
  const img=await p.screenshot({path:dir+name+'.png'})
  await sharp(img).resize(864).toFile('temp/'+name+'.png')
  console.log(name,await p.evaluate(()=>[deep.player.position.toArray(),deep.state(),deep.info()]))
 }
 const pose=async(...v)=>{
  await p.evaluate(v=>{deep.key.clear();deep.pose(...v)},v)
  await tick(42)
 }


 await shot('01-arrival')
 await p.mouse.click(920,527)
 await pose(-1.14,1.45,-.48,.138,3.14)
 await p.keyboard.press('F1');await shot('02-wheel')
 await pose(5.03,-1.38,.96,.155,2.8)
 await shot('03-spillway');await p.keyboard.press('F1')
 await pose(.81,6.68,0,-.24,2.87)
 await p.mouse.down();await tick(12)
 await p.evaluate(()=>deep.aim(-.88,-.239))
 await tick(5);await shot('04-strike')
 await p.evaluate(()=>deep.aim(0,-.23));await tick(96);await p.mouse.up()
 await tick(95)
 await pose(3.65,8.36,Math.PI+.29,.086,3.1)
 await shot('05-station')
 await pose(-1.14,3.93,.1,-.064,3.32)
 await p.evaluate(()=>{deep.key.add('KeyW');deep.key.add('ShiftLeft')})
 await tick(24)
 await shot('06-wade')
}finally{await b.close();await host.close()}
