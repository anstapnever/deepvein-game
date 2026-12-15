import {browser} from './machine.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createProfile,saveKey,orders,loadCount,inspect} from '../src/progression.js'
const b=await browser()
const dir='deliverables/depths/'
fs.mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:1920,height:1080}})
const errors=[]
p.setDefaultTimeout(45000)
p.on('pageerror',e=>{console.log('EXCEPTION',e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){console.log('ERROR',m.text().slice(0,170));errors.push(m.text().slice(0,150))}})
const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>16)
const state=()=>p.evaluate(()=>deep.ui.profile)
async function shot(id){
 const image=await p.screenshot({path:dir+id+'.png'})
 await sharp(image).resize(860).toFile('temp/deep-'+id+'.png')
}
const main=p.locator('main:not([hidden])')
const click=id=>main.locator('button[data-id="'+id+'"]').click()
const press=code=>p.keyboard.press(code)
async function interact(x,z,a,tip){
 await p.evaluate(v=>deep.pose(...v),[x,z,a,.1,3.06])
 await p.waitForFunction(t=>document.querySelector('main:not([hidden]) #interaction')?.textContent.includes(t),tip,{timeout:9000})
 await press('e')
}
async function ride(to){
 const from=(await state()).zone
 if(from)await interact(0,12,Math.PI,'Mine lift')
 else await interact(-11,-7,0,'Mine lift')
 if(from===1&&to===2)await shot('lift')
 await click('floor'+to)
 if(to===2)await shot('confirm')
 const now=Date.now()
 await click('ride')
 await p.waitForFunction(z=>deep.ui.profile.zone===z&&deep.frames.length>12,to)
 await p.evaluate(()=>deep.detailed)
 console.log('travel',from,to,Date.now()-now,await p.evaluate(()=>deep.ui.profile.coins))
}
async function check(zone){
 const info=await p.evaluate(()=>({names:[...new Set(deep.field.nodes.map(n=>n.id))],size:deep.field.nodes.length,pos:deep.player.position.toArray(),graphics:deep.info(),gpu:deep.gpu}))
 console.log(zone,info)
 await p.waitForTimeout(720)
 await shot('floor'+zone)
 assert.equal(info.names.length,8)
 const profile=await state()
 if(zone===2)await interact(-7.72,10.3,Math.PI,'Contracts')
 else await interact(8.04,11.11,Math.PI,'Contracts')
 await main.locator('[data-id="order0"]').waitFor({timeout:4000})
 await shot('orders'+zone)
 await click('order0')
 assert.equal(orders(await state())[0].tracked,true)
 await click('close')
 await p.evaluate(()=>{
  const {x,z}=deep.field.nodes[0].position
  deep.pose(x,z+1.26,0,-.17)
 })
 await p.waitForTimeout(500)
 await shot('ore'+zone)
 await p.evaluate(()=>deep.mine(true))
 await p.waitForFunction(n=>deep.ui.profile.mined>n,profile.mined,{timeout:5000})
 await p.evaluate(()=>deep.mine(false))
 const after=await state()
 assert.equal(loadCount(after),loadCount(profile)+zone+1)
 if(zone===4){
  await p.evaluate(()=>{deep.pose(0,8.1,0,-.16);deep.key.add('KeyW')})
  await p.waitForFunction(()=>deep.player.position.z<1.7,null,{timeout:4000})
  await p.evaluate(()=>deep.key.clear())
  await shot('bridge')
 }
}
try{
 await p.goto('http://127.0.0.1:5173/?play')
 await ready()
 await shot('guide')
 const seed=Object.assign(createProfile(),{tool:6,pack:5,wins:15,coins:50000,deepest:1,zone:1,guide:31})
 await p.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[saveKey,seed])
 await p.reload();await ready();await p.mouse.click(850,440)
 for(const zone of [2,3,4]){
  await ride(zone)
  await check(zone)
 }
 const before=await state()
 await ride(0);await ride(4)
 assert.deepEqual(await state(),before)
 await p.reload();await ready()
 assert.deepEqual(await state(),before)
 assert.deepEqual(errors,[])
 console.log('Verified',before.coins,before.mined,before.zone)
}finally{await b.close()}
