import {browser} from './machine.mjs'
import {preview} from 'vite'
import {createProfile,saveKey} from '../src/progression.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const tag=process.argv[2]||'after'
const from=Number(process.argv[3]||2)
const host=await preview({build:{outDir:tag==='before'?'temp/before-feedback-v2':'dist'},preview:{host:'127.0.0.1',port:4189,strictPort:true}})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.setDefaultTimeout(38000)
 p.on('console',e=>{if(e.type()==='error'||e.text().includes('skipped')){console.log(e.text().slice(0,220));errors.push(e.text().slice(0,50))}})
 const errors=[]
 p.on('pageerror',err=>{console.log(err.message);errors.push(err.message)})
 const click=id=>p.locator('button[data-id='+id+']:visible').click()
 const press=k=>p.keyboard.press(k)
 const base='http://127.0.0.1:4189/'
 await p.goto(base)
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,{...createProfile(),zone:from,deepest:4,wins:31,coins:4188,guide:31,tool:4}])
 await p.goto(base+'?play'+(tag==='webgl'?'&gl':''))
 await p.waitForFunction(()=>window.deep?.frames.length>20)
 await p.mouse.click(813,305)
 await p.evaluate(()=>{window.stalls=[];window.lastDraw=performance.now()
 function watch(){let now=performance.now();const d=now-lastDraw;lastDraw=now;if(d>22)stalls.push([Math.round(now),Math.round(d)]);requestAnimationFrame(watch)}
 requestAnimationFrame(watch)})
 const mark=name=>p.evaluate(n=>performance.mark(n),name)
 await mark('open lift')
 await p.evaluate(z=>z?deep.pose(0,12,Math.PI,.1):deep.pose(-11,-6.92,0,.1),from)
 await p.waitForTimeout(410);await mark('lift input');await press('e');await mark('lift panel');await click('floor'+(from+1));await p.waitForTimeout(600);await click('ride')
 if(tag==='photo'){
  await p.waitForTimeout(2350)
  await p.screenshot({path:'deliverables/release/lift.png'})
 }
 await p.waitForFunction(z=>deep.ui.profile.zone===z&&!document.querySelector('.ride'),from+1)
 await p.waitForTimeout(680)
 await p.screenshot({path:'temp/arrive-'+tag+from+'.jpg'})
 await mark('open challenge');await press('b')
 await p.waitForTimeout(780);await mark('enter');await click('start')
 await p.waitForFunction(()=>deep.duel.round?.time>.85)
 await p.mouse.down();await p.waitForTimeout(2400);await p.mouse.up()
 await p.screenshot({path:'temp/arena-'+tag+from+'.jpg'})
 const data=await p.evaluate(()=>({gpu:deep.gpu,stalls,marks:performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)]),wallet:deep.ui.profile.coins}))
 console.log(JSON.stringify(data))
 fs.writeFileSync('temp/stalls-'+tag+from+'.json',JSON.stringify(data))
 assert.deepEqual(errors,[]);assert.equal(data.wallet,4188)
}finally{await b.close();await host.close()}
