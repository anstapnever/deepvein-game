import {browser} from './machine.mjs'
import {saveKey,createProfile} from '../src/progression.js'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const dir='deliverables/action/'
fs.mkdirSync(dir,{recursive:true})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.setDefaultTimeout(40000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const shot=async name=>{const png=await p.screenshot({path:dir+name+'.png'});await sharp(png).resize(960).toFile('temp/g-'+name+'.jpg')}
 const click=id=>p.locator('main:not([hidden]) button[data-id="'+id+'"]').click()
 await p.goto('http://127.0.0.1:5173/')
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,{...createProfile(),zone:2,deepest:4,coins:6543,guide:31,tool:5}])
 await p.route('**/glacial-gi.webp*',async route=>{await new Promise(r=>setTimeout(r,6300));await route.continue()})
 await p.goto('http://127.0.0.1:5173/?play')
 await p.waitForFunction(()=>window.deep?.frames.length>15)
 await p.mouse.click(550,342);await p.keyboard.press('Escape')
 await p.waitForTimeout(400);await shot('quick-settings')
 await click('keys');await p.locator('.controls').waitFor();await p.keyboard.press('Escape')
 await click('settings');await p.locator('section[data-menu=settings]').waitFor();await p.keyboard.press('Escape')
 await click('close')
 for(const dest of [3,2]){
  await p.evaluate(()=>deep.pose(0,12,Math.PI,.1,3.06));await p.waitForTimeout(460)
  await p.keyboard.press('e');await click('floor'+dest);await click('ride')
  const ride=p.locator('.rideStatus')
  await ride.waitFor();await p.waitForTimeout(1580)
  assert.match(await ride.innerText(),dest===3?/descending/i:/ascending/i)
  await shot(dest===3?'descending':'ascending')
  const matrix=()=>ride.evaluate(el=>getComputedStyle(el.firstChild,'::after').transform)
  const m=await matrix();await p.waitForTimeout(190);assert.notEqual(await matrix(),m)
  if(dest===3){
   await p.waitForFunction(()=>document.querySelector('.rideStatus strong')?.textContent==='Loading level',null,{timeout:7200})
   await shot('preparing')
  }
  await ride.waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>[deep.ui.profile.zone,deep.ui.profile.coins]),[dest,6543])
 }
 assert.deepEqual(errors,[])
 console.log('Settings, controls, descent, slow loading, ascent and balance passed')
}finally{await b.close()}
