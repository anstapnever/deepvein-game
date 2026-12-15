import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {createProfile,saveKey} from '../src/progression.js'
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,230))})
const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>15,null,{timeout:42000})
const state=()=>p.evaluate(()=>deep.ui.profile)
const pose=async(x,z,a=0,pitch=.08)=>{
 await p.evaluate(v=>deep.pose(...v),[x,z,a,pitch])
 // A cold shader compile can take longer than a fixed delay after teleport.
 // Do not send input until the active zone has rendered the new station.
 const hint=x===6?'Outfitter':x===-11||x===0?'Mine lift':x===4.8?'Sell ore':null
 if(hint)await p.waitForFunction(text=>!deep.ui.paused&&document.querySelector('main:not([hidden]) #interaction')?.textContent.includes(text),hint,{timeout:15000})
 else await p.waitForTimeout(280)
}
const shot=async name=>{
 const img=await p.screenshot({path:'temp/'+name+'-full.png'})
 await sharp(img).resize(880).toFile('temp/'+name+'.png')
}
const ride=async zone=>{
 if(zone===1)await pose(-11,-7.05)
 else await pose(0,11.98,Math.PI)
 await p.keyboard.press('e')
 const choose=p.locator('main:not([hidden]) button[data-id="floor'+zone+'"]')
 await choose.click()
 const balance=await state()
 await p.locator('main:not([hidden]) button[data-id="back"]').click()
 assert.deepEqual(await state(),balance)
 await choose.click()
 await p.locator('main:not([hidden]) button[data-id="ride"]').waitFor({timeout:5500})
 const start=Date.now()
 await p.locator('main:not([hidden]) button[data-id="ride"]').click()
 if(zone&&process.argv.includes('--photos')){
  await p.waitForTimeout(1810)
  await shot('lift2')
 }
 await p.waitForFunction(z=>deep.ui.profile.zone===z&&deep.frames.length>=3,zone,{timeout:23000})
 const ms=Date.now()-start
 console.log(await p.evaluate(()=>performance.getEntriesByType('mark').slice(-11).map(m=>[m.name,Math.round(m.startTime)])))
 console.log('Travel',zone,ms,'ms',await p.evaluate(()=>[deep.ui.profile.coins,!!document.pointerLockElement,document.querySelectorAll('main').length]))
 assert.equal(await p.locator('main').count(),1)
 return ms
}
try{
 await p.goto('http://127.0.0.1:5173/?play')
 await ready()
 await p.evaluate(()=>deep.pose(-11,-4.55,0,0))
 await p.waitForTimeout(350);await p.keyboard.press('e')
 assert.equal(await p.evaluate(()=>deep.ui.paused),false)
 await pose(-11,-7.05)
 await p.keyboard.press('e')
 assert.equal(await p.locator('button[data-id="floor1"]').isDisabled(),true)
 const s=createProfile();s.coins=181;s.tool=2;s.pack=1;s.wins=1;s.ore[1]=1;s.discovered[1]=true
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,s])
 await p.reload();await ready();await p.mouse.click(903,521)
 await pose(6,-5.82);await p.keyboard.press('e')
 await p.locator('main:not([hidden]) button[data-id="tool"]').waitFor()
 await p.waitForTimeout(3400)
 await p.keyboard.press('Tab')
 const down=await ride(1)
 assert.equal((await state()).coins,25)
 await p.waitForTimeout(660);await shot('arrival')
 await pose(.81,6.61,0,-.19)
 await p.mouse.down()
 await p.waitForFunction(()=>deep.ui.profile.ore[13]===2,null,{timeout:4400})
 await p.mouse.up()
 await pose(4.8,10.9,Math.PI)
 await p.keyboard.press('e')
 assert.equal((await state()).coins,78)
 const up=await ride(0)
 assert.equal((await state()).coins,78)
 const repeat=await ride(1)
 assert.equal((await state()).coins,78)
 const saved=await state()
 await p.reload();await ready()
 assert.deepEqual(await state(),saved)
 assert.equal(await p.evaluate(()=>deep.field.nodes[0].id),13)
 await p.goto('http://127.0.0.1:5173/?tour')
 await ready()
 assert.equal((await state()).coins,0)
 await pose(.81,6.61,0,-.22)
 await p.evaluate(()=>deep.mine(true))
 await p.waitForFunction(()=>deep.ui.profile.mined===1,null,{timeout:4000})
 assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey),saved)
 assert.deepEqual(errors,[])
 const result={down,up,repeat,coins:saved.coins,sale:53,save:true,tourIsolated:true}
 fs.writeFileSync('temp/ride.json',JSON.stringify(result,null,2))
 console.log(result)
}catch(e){
 console.log('At failure',await p.evaluate(()=>[deep.player.position.toArray(),deep.ui.paused,document.querySelector('main:not([hidden])')?.innerText.slice(-320)]))
 throw e
}finally{console.log('Errors',errors.slice(0,5));await b.close()}
