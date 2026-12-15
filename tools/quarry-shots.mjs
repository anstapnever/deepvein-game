import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const dir='deliverables/quarry/'
fs.mkdirSync(dir,{recursive:true})
import {preview} from 'vite'
const host=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
p.on('pageerror',e=>console.log(e.stack?.slice(0,550)))
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,300))})
try{
 await p.goto('http://127.0.0.1:4173/'+(process.argv[2]||'?quarry&capture'))
 await p.waitForFunction(()=>window.deep?.frames.length>15)
 await p.waitForFunction(()=>window.deep?.frame)
 await p.evaluate(async()=>{
  await deep.detailed
  let i=0
  window.advance=async n=>{for(let j=0;j<n;j++){if(j%3===0)await new Promise(requestAnimationFrame);deep.frame(i++)}}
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

 await shot('01-sunset')
 await p.mouse.click(900,540)
 await pose(-.3,14.76,0,-.223,2.94)
 await p.mouse.down()
 await tick(12)
 await p.evaluate(()=>deep.aim(-.84,-.213))
 await tick(6)
 await shot('02-malachite')
 await p.evaluate(()=>deep.aim(0,-.2));await tick(114)
 await p.waitForFunction(()=>deep.ui.profile.mined>0)
 await p.mouse.up()
 await tick(175)
 await pose(-7.03,9.24,-.33,.087,2.55)
 await shot('03-headframe')
 await pose(-4.46,-4.63,.35,.089,3.89)
 await shot('04-exchange')
 await p.keyboard.press('e')
 await pose(6,-5.79,-.16,.044,3)
 await p.keyboard.press('e')
 await p.waitForTimeout(300)
 await shot('05-outfitter')
 await p.keyboard.press('Tab')
 await pose(-1.56,11.46,-.05,-.019,3.8)
 await p.evaluate(()=>{deep.key.add('KeyW');deep.key.add('ShiftLeft')})
 await tick(24)
 await shot('06-sprint')
}finally{await b.close();await host.close()}
