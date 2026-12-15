import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import {createProfile,saveKey,offer} from '../src/progression.js'
const b=await browser()
const p=await b.newPage({viewport:{width:1920,height:1080}})
const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>16,null,{timeout:40000})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
try{
 // Use an isolated test profile with steel already equipped.
 const s=createProfile();s.tool=1
 await p.goto('http://127.0.0.1:5173/?quarry')
 await ready();await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,s])
 await p.reload();await ready();await p.mouse.click(943,508)
 for(let id=0;id<8;id++){
  await p.evaluate(id=>{
   const {x,z}=deep.field.nodes.find(n=>n.id===id).position
   deep.pose(x,z+1.31,0,-.23)
  },id)
  await p.waitForTimeout(160)
  await p.mouse.down()
  await p.waitForFunction(id=>deep.ui.profile.discovered[id],id,{timeout:4500})
  await p.mouse.up()
 }
 const bag=await p.evaluate(()=>deep.ui.profile)
 assert.equal(bag.mined,8);assert.equal(bag.ore.reduce((a,v)=>a+v,0),8)
 assert.equal(offer(bag),129)
 await p.evaluate(()=>deep.pose(14,-7.3,0,.04))
 await p.waitForTimeout(380)
 await p.keyboard.press('Tab')
 await p.waitForFunction(()=>document.querySelector('section').textContent.includes('Field pack'))
 await p.waitForTimeout(300)
 await p.screenshot({path:'devlog/progress/2026-12-15_field_pack.png'})
 assert.deepEqual(errors,[])
 console.log('All eight deposits reachable. Full variety, sale value',offer(bag))
}finally{console.log(errors);await b.close()}
