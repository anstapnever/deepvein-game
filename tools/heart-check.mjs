import {browser} from './machine.mjs'
import {aimForTest} from './aim-input.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const b=await browser(),dir='deliverables/finale/'
fs.mkdirSync(dir,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,400))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,260))})
 await p.addInitScript('window.hitTest='+aimForTest.toString())
 await p.goto('http://127.0.0.1:5173/?tour=lava&capture')
 await p.waitForFunction(()=>!!window.deep?.frame,null,{timeout:55000})
 await p.evaluate(()=>deep.detailed)
 await p.mouse.click(880,555)
 await p.evaluate(()=>{
  let i=0
  window.run=async(n,fire=false)=>{
   for(let j=0;j<n;j++){
    if(fire)hitTest()
    deep.mine(fire)
    deep.frame(i++)
    if(j%4===0)await new Promise(requestAnimationFrame)
   }
  }
 })
 const go=async()=>{
  await p.keyboard.press('b')
  await p.locator('button[data-id="start"]').click()
  await p.evaluate(async()=>{
   // Short test fixture, not a combat benchmark.
   deep.duel.round.core.hp=60
   await run(78,true)
   if(!deep.duel.round.finale)throw Error('Missing victory')
  })
 }
 await go()
 for(const [n,name] of [[24,'fall'],[75,'rise'],[49,'split'],[74,'open'],[116,'heart'],[155,'wide'],[126,'return']]){
  await p.evaluate(n=>run(n),n)
  const png=await p.screenshot({path:dir+name+'.png'})
  await sharp(png).resize(960).toFile('temp/g-'+name+'.jpg')
  console.log(name,await p.evaluate(()=>[deep.duel.round?.elapsed,deep.info(),deep.ui.profile.geodes]))
 }
 assert.equal(await p.evaluate(()=>deep.duel.round),null)
 assert.equal(await p.evaluate(()=>deep.ui.profile.geodes),3)
 await go()
 await p.evaluate(()=>run(54))
 await p.keyboard.press('Escape')
 const t=await p.evaluate(()=>deep.duel.round.elapsed)
 await p.evaluate(()=>run(14))
 assert.equal(await p.evaluate(()=>deep.duel.round.elapsed),t)
 await p.keyboard.press('Escape')
 await p.keyboard.press('e')
 await p.evaluate(()=>run(3))
 assert.equal(await p.evaluate(()=>deep.duel.round),null)
 assert.equal(await p.evaluate(()=>deep.ui.profile.geodes),3)
 assert.deepEqual(errors,[])
 console.log('Normal ending, pause, skip and practice payout passed')
}finally{await b.close()}
