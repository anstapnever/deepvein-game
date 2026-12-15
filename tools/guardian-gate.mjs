import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import {aimForTest} from './aim-input.mjs'
import {createProfile,saveKey} from '../src/progression.js'
import sharp from 'sharp'
const b=await browser()
const p=await b.newPage({viewport:{width:1920,height:1080}})
const errors=[]
p.on('pageerror',e=>{console.log('ERROR',e.message);errors.push(e.message)})
const state=()=>p.evaluate(()=>deep.ui.profile)
const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>15,null,{timeout:55000})
const action=id=>p.locator('main:not([hidden]) button[data-id="'+id+'"]')
const click=id=>action(id).click({timeout:5000})
const press=k=>p.keyboard.press(k)
const shot=async id=>{
 await p.waitForTimeout(490)
 const png=await p.screenshot({path:'deliverables/guardians/'+id+'.png'})
 await sharp(png).resize(960).toFile('temp/g-'+id+'.jpg')
}
async function station(x,z,name){
 await p.evaluate(([x,z])=>deep.pose(x,z,0,0),[x,z])
 await p.waitForFunction(t=>document.querySelector('main:not([hidden]) #interaction').innerText.includes(t),name,{timeout:5500})
 await press('e')
}
try{
 const old=Object.assign(createProfile(),{coins:638,guide:31})
 delete old.wins;delete old.glove;delete old.armor
 await p.goto('http://127.0.0.1:5173/?play')
 await ready()
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,old])
 await p.reload();await ready()
 await p.mouse.click(890,480);await p.waitForFunction(()=>!!document.pointerLockElement)
 await station(6,-6.5,'Outfitter')
 await shot('shop')
 for(const kind of ['armor','glove','tool','pack','tool'])await click(kind)
 assert.equal((await state()).coins,156)
 await click('close')
 await station(-11,-7,'Mine lift')
 await click('floor1')
 assert.match(await p.locator('.liftNeeds.denied:visible').innerText(),/Defeat The Burrow King/)
 assert.equal((await state()).coins,156)
 await shot('locked')
 await click('challenge');await click('start')
 await p.waitForFunction(()=>deep.duel.round?.time>1.1)
 await press('1')
 await p.mouse.down();await p.waitForTimeout(300)
 assert.equal(await p.evaluate(()=>deep.duel.round.core.hp),490)
 await p.mouse.up();await press('2')
 await press('Escape');await action('retreat').waitFor()
 await click('retreat')
 assert.equal((await state()).wins,0)
 await press('b');await click('start')
 await p.waitForFunction(()=>deep.duel.round?.time>1)
 await p.waitForFunction(()=>!!document.pointerLockElement)
 await p.mouse.down()
 await p.addScriptTag({content:"window.trackForTest="+aimForTest.toString()})
 await p.evaluate(()=>{
  let d=1
  const move=()=>{
   const {key,duel,player}=deep
   key.clear()
   if(!duel.round||duel.round.state!=='live')return
   window.trackForTest()
   if(player.position.x*d>4)d=-d
   key.add(d>0?'KeyD':'KeyA')
   requestAnimationFrame(move)
  }
  move()
 })
 await p.waitForFunction(()=>deep.duel.round?.state!=='live',null,{timeout:54000})
 await p.mouse.up()
 assert.equal((await state()).wins,1)
 await p.waitForFunction(()=>!deep.duel.round)
 await p.reload();await ready()
 const won=await state()
 assert.equal(won.coins,156);assert.equal(won.wins,1)
 await station(-11,-7,'Mine lift')
 assert.ok(await action('floor1').isEnabled())
 await shot('open')
 await click('floor1');await click('ride')
 await p.waitForFunction(()=>deep.ui.profile.zone===1,null,{timeout:50000})
 await p.reload();await ready()
 assert.deepEqual(await state(),{...won,coins:0,zone:1,deepest:1})
 assert.deepEqual(errors,[])
 console.log('Restored old profile, bought four gear types, gate checks, retreat, combat with mouse held, saved victory, paid fare once and reloaded successfully.')
}finally{await b.close()}
