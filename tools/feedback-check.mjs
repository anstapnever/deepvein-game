import {browser} from './machine.mjs'
import {createProfile,saveKey} from '../src/progression.js'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const root='deliverables/feedback/'
fs.mkdirSync(root,{recursive:true})
const serve=outDir=>preview({build:{outDir},preview:{host:'127.0.0.1',port:4188,strictPort:true}})
const prior='temp/before-feedback-v2'
let host=await serve(fs.existsSync(prior)?prior:'dist')
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.setDefaultTimeout(35000)
 const errs=[]
 p.on('pageerror',err=>{console.log(err.message);errs.push(err.message)})
 const base='http://127.0.0.1:4188/'
 const key=k=>p.keyboard.press(k)
 const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>15)
 const shot=async name=>{
  const png=await p.screenshot({path:root+name+'.png'})
  await sharp(png).resize(840).toFile('temp/'+name+'.jpg')
 }
 const pose=async(...args)=>{await p.evaluate(a=>deep.pose(...a),args);await p.waitForTimeout(330)}
 const seed=Object.assign(createProfile(),{coins:1587,earned:7201,mined:82,deepest:3,wins:7,pack:2,guide:31,glove:2,armor:1,contract21:2})
 seed.ore[1]=5;seed.discovered[1]=true
 await p.goto(base)
 await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,seed])
 await p.goto(base+'?play')
 await ready()
 assert.deepEqual(await p.evaluate(()=>deep.ui.profile),seed)
 await p.goto('about:blank')
 await host.close()
 host=await serve('dist')
 await p.goto(base)
 await p.locator('#embark').click();await ready()
 assert.deepEqual(await p.evaluate(()=>deep.ui.profile),seed)
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),saveKey),JSON.stringify(seed))
 console.log('Old and new release read identical test save, including completed levels, gear, inventory and contracts')
 await p.mouse.click(610,420)
 await p.evaluate(()=>deep.sound.enable())
 await pose(-11,-3.4,0,.2,3.15)
 await shot('lift-board')
 await pose(-11,-6.85,0,.2,3.3)
 await key('e')
 await p.locator('section[data-menu=lift]:visible').waitFor()
 await key('Escape')
 const unpaused=async()=>assert.deepEqual(await p.evaluate(()=>[deep.ui.paused,!!document.pointerLockElement||deep.ui.freeLook]),[false,true])
 await unpaused()
 for(const [x,z,menu] of [[6,-6.91,'shop'],[2.23,-6.42,'orders']]){
  await pose(x,z,0,.03)
  await key('e')
  await p.locator('section[data-menu='+menu+']:visible').waitFor()
  await key('Escape')
  await p.waitForTimeout(120)
  await unpaused()
  const yaw=await p.evaluate(()=>deep.camera.rotation.y)
  await p.mouse.move(menu==='shop'?742:570,420,{steps:3})
  await p.waitForTimeout(120)
  assert.ok(Math.abs((await p.evaluate(()=>deep.camera.rotation.y))-yaw)>.05)
  console.log(menu,'closed with one Escape and mouse turned the camera')
 }
 await p.evaluate(()=>document.exitPointerLock())
 await p.locator('section[data-menu=pause]:visible').waitFor()
 await p.waitForTimeout(135)
 await key('Escape')
 await unpaused()
 await key('Escape')
 await p.locator('section[data-menu=pause]:visible').waitFor()
 await p.evaluate(()=>{
  const c=document.querySelector('canvas'),request=c.requestPointerLock.bind(c)
  c.requestPointerLock=async()=>{c.requestPointerLock=request;throw new DOMException('User activation required','NotAllowedError')}
 })
 await key('Escape')
 await unpaused()
 assert.equal(await p.evaluate(()=>deep.ui.freeLook),true)
 const yaw=await p.evaluate(()=>deep.camera.rotation.y)
 await p.mouse.move(904,410,{steps:4});await p.waitForTimeout(95)
 assert.ok(Math.abs(await p.evaluate(()=>deep.camera.rotation.y)-yaw)>.06)
 await key('w')
 assert.equal(await p.evaluate(()=>!!document.pointerLockElement),true)
 console.log('Escape relock refusal: camera before click, then capture on keyboard gesture')
 await pose(-3,-5.9,0,.07)
 await p.evaluate(()=>{
  const start=AudioBufferSourceNode.prototype.start
  window.clinks=[]
  AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer?.numberOfChannels===2&&this.buffer.duration<.45)clinks.push(this.buffer.duration);return start.apply(this,a)}
 })
 await key('e')
 await p.waitForTimeout(325)
 assert.equal(await p.evaluate(()=>deep.ui.profile.sales),1)
 console.log('Coin layers',await p.evaluate(()=>clinks))
 assert.equal(await p.evaluate(()=>clinks.length),2)
 await key('e')
 assert.equal(await p.evaluate(()=>clinks.length),2)
 await p.evaluate(()=>{deep.ui.profile.wins=0})
 await key('b')
 await p.locator('button[data-id=start]').click()
 await p.waitForSelector('.arenaRide')
 await shot('guardian-loading')
 await p.waitForFunction(()=>deep.duel.round?.time>.41&&!deep.ui.entering)
 await key('1')
 await p.waitForTimeout(300)
 await shot('guardian-lesson')
 assert.match(await p.locator('#interaction').innerText(),/2.*Gauntlet.*LMB/i)
 await key('2')
 assert.equal(await p.evaluate(()=>deep.duel.slot),2)
 assert.deepEqual(errs,[])
 console.log('Verified entry, gauntlet tutorial and slot switch')
}finally{await b.close();await host.close()}
