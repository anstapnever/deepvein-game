import {browser} from './machine.mjs'
import {createProfile,saveKey} from '../src/progression.js'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const b=await browser()
const dir='deliverables/menu/'
fs.mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:1920,height:1080}})
const err=[]
p.on('pageerror',e=>{err.push(e.message);console.log('ERROR',e.stack?.slice(0,300))})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
const click=s=>p.locator(s).evaluate(el=>el.click())
const shot=async name=>{
 await p.waitForTimeout(470)
 const png=await p.screenshot({path:dir+name+'.png'})
 await sharp(png).resize({width:960,height:640,fit:'inside'}).toFile('temp/g-'+name+'.jpg')
}
const ready=async()=>{
 await p.waitForSelector('#embark')
 await p.waitForFunction(()=>window.virtualPointer)
 await p.evaluate(async()=>{const img=new Image();img.src='/gallery.webp';await img.decode()})
 assert.ok(await p.evaluate(()=>!document.pointerLockElement&&!window.deep&&!document.querySelector('canvas')))
}
try{
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Network.enable')
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
 await cdp.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:6250000,uploadThroughput:6250000,latency:20})
 await p.goto('http://127.0.0.1:5173/',{waitUntil:'commit'})
 await ready()
 console.log('Menu at 50 Mb/s',await p.evaluate(()=>[performance.now(),performance.getEntriesByType('resource').reduce((a,b)=>a+b.transferSize,0)]))
 await shot('title')
 await click('#primer');await shot('primer');await click('[data-pref="back"]')
 await click('#tune');await shot('title-settings');await click('[data-pref="back"]')
 await p.setViewportSize({width:390,height:844})
 await shot('mobile')
 await p.setViewportSize({width:1920,height:1080})
 const s=Object.assign(createProfile(),{zone:1,deepest:1,coins:712,tool:2,pack:1,mined:25,earned:1300})
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,s])
 await p.reload({waitUntil:'commit'});await ready()
 assert.match(await p.locator('#embark').innerText(),/continue/i)
 await shot('continue')
 if(process.argv.includes('--resume')){
  await click('#embark')
  await p.waitForFunction(()=>window.deep?.frames.length>16,null,{timeout:66000})
  assert.equal(await p.evaluate(()=>deep.ui.profile.coins),712)
  assert.equal(await p.evaluate(()=>deep.ui.profile.zone),1)
  await shot('resumed')
  await p.evaluate(()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'})))
  await p.locator('[data-id="home"]').click()
  await ready()
  assert.match(await p.locator('#embark').innerText(),/continue/i)
 }
 assert.deepEqual(err,[])
 console.log('Title checks passed. Resume tested:',process.argv.includes('--resume'))
}finally{await b.close()}
