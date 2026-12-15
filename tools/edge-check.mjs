import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import {preview} from 'vite'

const host=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
let b
try{
 b=await browser('msedge')
 const p=await b.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(60000)
 await p.goto('http://127.0.0.1:4173/')
 await p.locator('#embark').click()
 await p.waitForFunction(()=>window.deep?.frames.length>15)
 await p.mouse.click(600,400)
 await p.keyboard.press('Escape')
 const settings=p.locator('section[data-menu=pause] [data-id=settings]')
 await settings.waitFor()
 const rect=await settings.boundingBox()
 assert.ok(rect.y<384)
 await settings.click()
 await p.locator('section[data-menu=settings]').waitFor()
 await p.keyboard.press('Escape')
 await p.locator('[data-id=close]').click()
 await p.keyboard.press('b')
 await p.locator('button[data-id=start]').click()
 await p.waitForFunction(()=>window.deep.duel.round?.life<100)
 console.log('Edge',b.version(),await p.evaluate(()=>[deep.gpu,deep.duel.round.life,document.querySelector('#vital strong').textContent]))
 await p.keyboard.press('Escape')
 await p.locator('[data-id=retreat]').click()
 assert.equal(await p.evaluate(()=>!!deep.duel.round),false)
 assert.deepEqual(errors,[])
}finally{await b?.close();await host.close()}
