import {browser} from './machine.mjs'
import {createProfile,saveKey,buy} from '../src/progression.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const dir='deliverables/outfitter/'
fs.mkdirSync(dir,{recursive:true})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.setDefaultTimeout(49000)
 p.on('pageerror',e=>{console.log(e.stack?.slice(0,450));errors.push(e.message)})
 const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>14)
 const shot=async name=>{
  await p.waitForTimeout(420)
  const png=await p.screenshot({path:dir+name+'.png'})
  await sharp(png).resize(960).toFile('temp/g-'+name+'.jpg')
 }
 const s=Object.assign(createProfile(),{coins:200000,deepest:4,wins:31,guide:31,mined:412,geodes:4})
 for(const k of ['tool','glove','armor','pack'])while(buy(s,k)){}
 s.ore[0]=53;s.coins=19
 const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
 const click=id=>p.locator('main:not([hidden]) button[data-id="'+id+'"]').click({timeout:5000})
 const press=key=>p.keyboard.press(key)
 const home='http://127.0.0.1:5173/'
 await p.goto(home)
 await p.evaluate(([k,s])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem('deepvein.settings.v1',JSON.stringify({sensX:72}))},[saveKey,s])
 await p.reload()
 await shot('continue-reset')
 await p.locator('#newRun').click()
 await press('Escape')
 assert.deepEqual(await saved(),s)
 await p.locator('#embark').click()
 await ready()
 await p.mouse.click(700,340)
 await p.evaluate(()=>deep.pose(6,-6.91,0,.1,3.06))
 await press('e')
 await shot('full-gear')
 assert.equal(await p.locator('[data-id="sell-pack-5"]').isEnabled(),false)
 await click('sell-glove-5')
 await shot('one-tier')
 const lower=await saved()
 assert.equal(lower.glove,4);assert.equal(lower.coins,12019)
 assert.equal(lower.wins,31);assert.equal(lower.ore[0],53)
 await click('glove')
 assert.deepEqual(await saved(),s)
 await click('sell-glove-5')
 await p.goto(home+'?play')
 await ready()
 assert.equal(await p.evaluate(()=>deep.ui.profile.glove),4)
 await p.mouse.click(700,340)
 await press('Escape')
 await shot('pause-reset')
 await click('reset')
 await shot('confirm-reset')
 await p.locator('.keepSave').click()
 assert.deepEqual(await saved(),lower)
 await click('reset')
 await p.locator('.eraseSave').click()
 await p.waitForFunction(()=>window.deep?.ui?.profile?.mined===0)
 await ready()
 await shot('fresh-start')
 assert.deepEqual(await p.evaluate(()=>deep.ui.profile),createProfile())
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('deepvein.settings.v1')).sensX),72)
 // Simulate another tab changing its save during the lobby confirmation.
 await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,s])
 await p.goto(home);await p.locator('#newRun').click()
 await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,lower])
 await p.locator('.eraseSave').click()
 assert.match(await p.locator('[role=alert]').textContent(),/another tab/)
 assert.deepEqual(await saved(),lower)
 await p.reload();await p.locator('#newRun').click()
 await p.locator('.eraseSave').click()
 await ready()
 assert.deepEqual(await p.evaluate(()=>deep.ui.profile),createProfile())
 assert.deepEqual(errors,[])
 console.log('Refund, re-buy, reload, pack overflow, pause and lobby reset, settings, stale-tab conflict passed.')
}finally{await b.close()}
