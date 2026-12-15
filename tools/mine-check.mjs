import {browser} from './machine.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {saveKey} from '../src/progression.js'
const b=await browser()
try{
 for(const mode of ['?tour','?tour&gl','']){
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
  await p.goto('http://127.0.0.1:5173/'+(mode||'?play'))
  await p.waitForFunction(()=>window.deep?.frames.length>12,null,{timeout:45000})
  await p.evaluate(()=>deep.detailed)
  await p.mouse.click(765,411)
  await p.keyboard.press('q')
  await p.waitForFunction(()=>document.querySelectorAll('main:not([hidden]) .signal:not([hidden])').length>1)
  await p.waitForTimeout(810)
  const state=await p.evaluate(()=>({renderer:deep.gpu,zone:deep.ui.profile.zone,count:deep.field.nodes.length,labels:[...document.querySelectorAll('.signal:not([hidden])')].map(el=>el.textContent).filter(Boolean)}))
  console.log(mode,state)
  assert.equal(state.zone,mode?1:0)
  assert.equal(state.count,mode?36:42)
  assert.ok(state.labels.length>0&&state.labels.length<=4)
  if(mode==='?tour'){
   const img=await p.screenshot({path:'temp/scan-full.png'})
   await sharp(img).resize(960).toFile('temp/scan.png')
  }
  await p.keyboard.press('q')
  assert.match(await p.locator('#toast').first().textContent(),/ready in/)
  await p.keyboard.press('F1')
  assert.equal(await p.locator('.survey').first().isVisible(),false)
  await p.keyboard.press('F1')
  await p.keyboard.press('Tab')
  assert.ok(await p.locator('#shade').first().isVisible())
  assert.equal(await p.locator('.survey').first().evaluate(e=>e.style.opacity),'0')
  await p.keyboard.press('Tab')
  if(mode)assert.equal(await p.evaluate(k=>localStorage.getItem(k),saveKey),null)
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await b.close()}
