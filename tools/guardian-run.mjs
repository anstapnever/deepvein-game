import {aimForTest} from './aim-input.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {browser} from './machine.mjs'
const b=await browser()
const dir='deliverables/guardians/'
fs.mkdirSync(dir,{recursive:true})
const names=['quarry','mine','crystal','ice','lava']
try{
 for(const id of (process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4])){
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  p.setDefaultTimeout(14000)
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,350));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,360))})
  const shot=async name=>{
   const png=await p.screenshot({path:dir+name+'.png'})
   await sharp(png).resize(960).toFile('temp/g-'+name+'.jpg')
  }
  await p.addInitScript("window.trackForTest="+aimForTest.toString())
  await p.goto('http://127.0.0.1:5173/?tour='+names[id])
  await p.waitForFunction(()=>window.deep?.frames.length>20,null,{timeout:42000})
  await p.evaluate(()=>deep.detailed)
  await p.mouse.click(920,414)
  if(id===0)await shot('pick')
  await p.keyboard.press('2')
  await p.waitForTimeout(730)
  if(!id)await shot('slots')
  await p.keyboard.press('1')
  await p.keyboard.press('b')
  await p.waitForTimeout(360)
  if(!id)await shot('challenge')
  await p.locator('button[data-id="start"]').click()
  await p.waitForFunction(()=>deep.duel.round?.time>1.1)
  if(id===0){
   await p.waitForFunction(()=>!!document.pointerLockElement)
   const view=()=>p.evaluate(()=>deep.camera.rotation.y)
   const old=await view()
   // Chromium's virtual pointer in headless mode may yield zero relative movement.
   await p.evaluate(()=>{for(let j=0;j<10;j++)dispatchEvent(new MouseEvent('mousemove',{movementX:88,movementY:0}))})
   await p.waitForTimeout(200)
   assert.ok(Math.abs(await view()-old)>.22,'Pointer did not turn camera')
   const turned=await view()
   await p.mouse.down();await p.keyboard.down('w');await p.waitForTimeout(540);await p.keyboard.up('w')
   await p.mouse.up()
   assert.ok(Math.abs(await view()-turned)<.001)
   assert.ok(await p.evaluate(()=>deep.duel.round.core.hp===deep.duel.round.core.max))
   await shot('miss')
   await p.keyboard.press('F1')
   assert.equal(await p.locator('main:not([hidden]) .reticle').isVisible(),false)
   await p.keyboard.press('F1')
  }
  await p.evaluate(()=>{
   let sign=1
   function act(){
    const {duel,key,player}=deep,a=duel.round
    if(!a||a.state!=='live'){key.clear();deep.mine(false);return}
    window.trackForTest()
    deep.mine(true)
    const p=player.position,z=p.z-duel.base
    if(sign*p.x>4.6)sign=-sign
    key.clear()
    key.add(sign>0?'KeyD':'KeyA')
    if(a.time>3.2&&a.time<9.3)key.add('ShiftLeft')
    if(Math.hypot(p.x,z+3.8)<7.8)key.add('KeyS')
    if(Math.hypot(p.x,z+3.8)>10.2)key.add('KeyW')
    for(const m of a.marks)if(m.kind==='wave'){
     const d=Math.hypot(p.x-m.x,z-m.z)-m.r
     if(d>1.8&&d<3.6)key.add('Space')
    }
    requestAnimationFrame(act)
   }
   act()
  })
  await p.waitForFunction(()=>deep.duel.round.time>2.06)
  await shot(names[id])
  console.log('Start',id,await p.evaluate(()=>[deep.gpu,deep.info(),deep.duel.round.life]))
  await p.waitForFunction(()=>deep.duel.round.time>4.96)
  await shot(names[id]+'-cast')
  await p.waitForFunction(()=>deep.duel.round?.time>7.15)
  await shot(names[id]+'-aim')
  await p.waitForFunction(()=>deep.duel.round?.state!=='live',null,{timeout:60000})
  const result=await p.evaluate(()=>deep.duel.round?.state)
  console.log('Result',id,await p.evaluate(()=>{const a=deep.duel.round;return [a?.state,a?.life,a?.core.hp,a?.time,deep.ui.profile.wins]}))
  await p.waitForTimeout(490);await shot(names[id]+'-end')
  await p.waitForFunction(()=>!deep.duel.round,null,{timeout:40000})
  assert.equal(await p.evaluate(()=>deep.duel.slot),1)
  assert.deepEqual(errors,[])
  await p.close()
  assert.equal(result,'won')
 }
}finally{await b.close()}
