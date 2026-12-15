import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const b=await browser()
try{
 for(const zone of [1,0]){
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5173/?capture'+(zone?'&tour':''))
 await p.waitForFunction(()=>window.deep?.frame,null,{timeout:50000})
 await p.evaluate(async()=>{
  await deep.detailed
  let j=0
  window.tick=async n=>{for(let i=0;i<n;i++){await new Promise(requestAnimationFrame);deep.frame(j++)}}
  await tick(20)
 })
 const step=n=>p.evaluate(n=>tick(n),n)
 const shot=async f=>{
  const img=await p.screenshot({path:'temp/'+f+'-full.png'})
  await sharp(img).resize(900).toFile('temp/'+f+'.png')
 }
 await shot('start'+zone)
 await p.mouse.click(900,500)
 await p.evaluate(async zone=>{
  if(zone)deep.pose(.81,6.69,0,-.14,3.12)
  else deep.pose(-.3,14.76,0,-.16,3.28)
  await tick(20)
  deep.mine(true)
  await tick(15)
  deep.aim(Math.PI,-.05)
  await tick(21)
 },zone)
 await shot('orbit'+zone)
 await p.evaluate(async()=>{
  deep.aim(1.24,-.15)
  for(let i=0;i<130;i++){
   await tick(1)
   if(deep.actions.BreakOre.isRunning()&&deep.actions.BreakOre.time>.37)return
  }
  throw Error('No finishing animation')
 })
 await shot('finish'+zone)
 await step(13);await shot('debris'+zone)
 await step(22)
 const win=await p.evaluate(()=>{
  deep.mine(false)
  return [deep.ui.profile.mined,deep.field.nodes[0].rest,deep.state()]
 })
 console.log('mining',zone,win);assert.equal(win[0],1);assert.ok(win[1]>28&&win[1]<=42)
 await p.keyboard.down('Space')
 const jumps=await p.evaluate(async()=>{
  let prev=false,count=0
  for(let i=0;i<137;i++){
   await tick(1)
   let now=deep.player.position.y>Math.max(-.26,deep.ground(deep.player.position.x,deep.player.position.z))+.2
   if(now&&!prev)count++
   prev=now
  }
  return count
 })
 await p.keyboard.up('Space')
 await step(54)
 console.log({jumps});assert.ok(jumps>=3);assert.deepEqual(errors,[])
 await p.close()
 }
}finally{await b.close()}
