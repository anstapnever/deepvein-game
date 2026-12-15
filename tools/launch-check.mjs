import {browser} from './machine.mjs'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {settingsKey,preset} from '../src/preferences.js'
const host=await preview({preview:{host:'127.0.0.1',port:4184,strictPort:true}})
const base='http://127.0.0.1:4184/'
const b=await browser()
const errors=[]
const shot=(p,id)=>p.screenshot({path:'deliverables/release/'+id+'.png'})
try{
 const mobile=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 await mobile.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{
  if(window.rejectCopy)throw Error('Test denial')
  window.copied=s
 }}}))
 await mobile.goto(base+'?utm_source=test')
 await mobile.locator('#copyLink').waitFor()
 for(const [width,height] of [[390,844],[360,640],[844,390]]){
  await mobile.setViewportSize({width,height})
  await mobile.waitForTimeout(160)
  await shot(mobile,'touch-'+width)
  const check=await mobile.evaluate(()=>{
   const r=q=>document.querySelector(q).getBoundingClientRect()
   const a=r('.launchers'),b=r('.desktop-link')
   return [a.bottom<=b.top||a.right<b.left,b.bottom<=innerHeight]
  })
  assert.deepEqual(check,[true,true])
 }
 await mobile.tap('#copyLink')
 await mobile.waitForFunction(()=>window.copied)
 assert.equal(await mobile.evaluate(()=>window.copied),base)
 await mobile.evaluate(()=>{window.rejectCopy=true})
 await mobile.tap('#copyLink')
 assert.equal(await mobile.locator('.desktop-link input:visible').inputValue(),base)
 await mobile.close()
 console.log('Touch menu and copy fallback OK')
 for(const gl of [false,true]){
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  p.setDefaultTimeout(55000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(gl)await p.addInitScript(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[settingsKey,preset(1)])
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  await cdp.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:6250000,uploadThroughput:6250000,latency:20})
  await p.goto(base+(gl?'?gl':''),{waitUntil:'domcontentloaded'})
  await p.locator('#embark').waitFor()
  assert.equal(await p.locator('#copyLink').isVisible(),false)
  const timing=await p.evaluate(()=>performance.now())
  await p.locator('#embark').click()
  await p.locator('.entry-progress').waitFor()
  if(!gl){await p.waitForTimeout(410);await shot(p,'opening')}
  await p.waitForFunction(()=>window.deep?.frames.length>1&&!document.querySelector('#entrance'))
  console.log(gl?'WebGL2':'WebGPU',{menu:timing,...await p.evaluate(()=>({gpu:deep.gpu,playable:performance.now(),mb:[...performance.getEntriesByType('resource'),...performance.getEntriesByType('navigation')].reduce((n,r)=>n+r.transferSize,0)/1e6}))})
  await p.mouse.click(840,400)
  await p.waitForTimeout(810)
  await shot(p,gl?'compatibility':'first-frame')
  await p.evaluate(()=>deep.pose(-11,-6.92,0,.1))
  await p.waitForTimeout(440)
  await p.keyboard.press('e')
  await p.locator('[data-id=floor1]:visible').click()
  await p.locator('.liftNeeds.denied:visible').waitFor()
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>!deep.ui.paused)
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await b.close();await host.close()}
