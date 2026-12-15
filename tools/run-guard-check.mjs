import {browser} from './machine.mjs'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const host=await preview({preview:{host:'127.0.0.1',port:4195,strictPort:true}})
const b=await browser()
try{
 const parent=await b.newPage({viewport:{width:1366,height:768}})
 const popup=parent.waitForEvent('popup')
 await parent.evaluate(()=>{window.open('about:blank','guardTest')})
 const p=await popup
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(20000)
 // The test harness never enters system fullscreen. Check only the game's
 // lock requests here. Below, test the actual Chrome exit dialog separately.
 await p.addInitScript(()=>{
  window.locks=[]
  window.simulateFullscreen=on=>{
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>on?document.documentElement:null})
   document.dispatchEvent(new Event('fullscreenchange'))
  }
  Object.defineProperty(navigator,'keyboard',{value:{
   async lock(keys){locks.push(keys);if(window.rejectLock)throw Error('Permission denied')},
   unlock(){locks.push('unlock')}
  }})
 })
 await p.goto('http://127.0.0.1:4195/')
 const ctrl=()=>p.keyboard.down('Control')
 const up=()=>p.keyboard.up('Control')
 const blocked=()=>p.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true})))
 await ctrl()
 assert.equal(await blocked(),false)
 await up()
 await p.locator('#embark').click()
 await p.waitForFunction(()=>window.deep?.frames.length>18)
 await p.mouse.click(722,440)
 assert.equal(await blocked(),false)
 await p.evaluate(()=>simulateFullscreen(true))
 await ctrl()
 await p.keyboard.down('w')
 assert.equal(await p.evaluate(()=>deep.key.has('KeyW')),true)
 await p.keyboard.up('w')
 await up()
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>deep.ui.paused)
 assert.deepEqual(await p.evaluate(()=>locks),[['KeyW'],'unlock'])
 await ctrl()
 assert.equal(await blocked(),false)
 await up()
 await p.locator('button[data-id=close]:visible').click()
 await p.evaluate(()=>simulateFullscreen(false))
 assert.deepEqual(await p.evaluate(()=>locks),[['KeyW'],'unlock',['KeyW'],'unlock'])
 await ctrl();await up();await p.waitForTimeout(400)
 assert.equal(await blocked(),false)
 await p.evaluate(()=>{window.rejectLock=true;simulateFullscreen(true)})
 await ctrl()
 assert.equal(await blocked(),true)
 await up()
 await p.evaluate(()=>simulateFullscreen(false))
 await ctrl()
 const prompt=p.waitForEvent('dialog',{timeout:5000})
 const closing=p.evaluate(()=>window.close())
 const dialog=await prompt
 assert.equal(dialog.type(),'beforeunload')
 await dialog.dismiss()
 await closing
 await up()
 await p.waitForTimeout(400)
 assert.ok(!p.isClosed())
 assert.equal(await blocked(),false)
 assert.deepEqual(errors,[])
 console.log('PASS: real beforeunload dismissed, tab remains open. Simulated fullscreen lock, pause, resume and denial OK.')
}finally{await b.close();await host.httpServer.close()}
