import {browser} from './machine.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await browser()
const p=await b.newPage({viewport:{width:1920,height:1080}})
const dir='deliverables/interface/'
fs.mkdirSync(dir,{recursive:true})
p.on('pageerror',e=>console.error(e.message))
try{
 await p.goto('http://127.0.0.1:5173/?tour=crystal')
 await p.waitForFunction(()=>window.deep?.frames.length>14,null,{timeout:55000})
 await p.evaluate(()=>deep.detailed)
 await p.mouse.click(830,430)
 // Walk the whole approach from spawn, including turning to face the board.
 console.log(await p.evaluate(async()=>{
  const pos=deep.player.position, start=pos.toArray()
  const frame=()=>new Promise(requestAnimationFrame)
  for(const [x,z] of [[-5.48,10.29],[-7.67,9.71]]){
   deep.key.add('KeyW')
   for(let i=0;i<580&&Math.hypot(x-pos.x,z-pos.z)>.16;i++){
    deep.aim(Math.atan2(x-pos.x,pos.z-z),-.1)
    await frame()
   }
   deep.key.clear()
  }
  deep.aim(Math.PI-.33,-.05)
  return [start,pos.toArray(),deep.gpu,deep.field.nodes.filter(n=>n.position.x< -4&&n.position.z>4).map(n=>[n.id,...n.position.toArray()])]
 }))
 const shot=async name=>{
  await p.waitForTimeout(540)
  const png=await p.screenshot({path:dir+name+'.png'})
  await sharp(png).resize(960).toFile('temp/ui-'+name+'.png')
 }
 await shot('board')
 assert.match(await p.locator('main:not([hidden]) #interaction').textContent(),/Contracts/)
 await p.keyboard.press('e')
 await shot('orders')
 await p.locator('[data-id="order0"]').click({timeout:4000})
 assert.equal(await p.evaluate(()=>deep.ui.profile.contract2pin),1)
 console.log('Walk and contract passed')
}finally{await b.close()}
