import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const dir='deliverables/lamp/'
fs.mkdirSync(dir,{recursive:true})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.setDefaultTimeout(49000)
 const shot=async name=>{
  await p.waitForTimeout(430)
  const png=await p.screenshot({path:dir+name+'.png'})
  await sharp(png).resize(960).toFile('temp/g-'+name+'.jpg')
 }
 await p.goto('http://127.0.0.1:5173/')
 const button=p.locator('.expand:visible')
 await button.click()
 await p.waitForSelector('.welcome-status:not(:empty)')
 await p.goto('http://127.0.0.1:5173/?tour=lava')
 await p.waitForFunction(()=>window.deep?.frames.length>20)
 await p.mouse.click(600,330)
 await p.keyboard.press('Escape')
 await shot('paused')
 const check=async()=>{
  const a=await button.boundingBox(),b=await p.locator('main:not([hidden]) section').boundingBox()
  assert.ok(a.x>=0&&a.x<innerWidthForTest*.1&&a.y>=0&&a.y<100)
  assert.ok(a.x+a.width<b.x||a.y+a.height<b.y)
 }
 let innerWidthForTest=1920
 await check()
 await button.click()
 await p.waitForSelector('.screenTools [role=status]:not(:empty)')
 assert.equal(await p.evaluate(()=>deep.ui.paused),true)
 // Fake the browser state entirely inside the test tab, including exit.
 await p.evaluate(()=>{
  let full=null
  function change(value){full=value;document.dispatchEvent(new Event('fullscreenchange'))}
  Object.defineProperty(document,'fullscreenElement',{get:()=>full})
  Object.defineProperty(document.documentElement,'requestFullscreen',{value:async()=>change(document.documentElement)})
  Object.defineProperty(document,'exitFullscreen',{value:async()=>change(null)})
 })
 await button.click()
 assert.equal(await button.getAttribute('aria-label'),'Exit fullscreen')
 for(const width of [1024,720,390]){
  innerWidthForTest=width
  await p.setViewportSize({width,height:744});await check()
 }
 await button.click()
 assert.equal(await button.getAttribute('aria-label'),'Fullscreen')
 await p.setViewportSize({width:1920,height:1080})
 await p.keyboard.press('Escape')
 assert.equal(await button.count(),0)
 await p.evaluate(()=>{deep.ui.profile.geodes=3})
 await p.keyboard.press('Tab')
 await shot('geodes')
 await p.locator('button[data-id=redeem]').click()
 assert.equal(await p.evaluate(()=>deep.ui.profile.coins),75)
 assert.equal(await p.locator('button[data-id=redeem]').count(),0)
 assert.deepEqual(errors,[])
 console.log('Verified pause fullscreen fallback, simulated enter/exit, spacing, resume and geode exchange.')
}finally{await b.close()}
