import {browser} from './machine.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createProfile,saveKey,orders,loadCount,inspect} from '../src/progression.js'
const b=await browser()
const dir='deliverables/depths/'
fs.mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:1920,height:1080}})
const errors=[]
p.setDefaultTimeout(45000)
p.on('pageerror',e=>{console.log('EXCEPTION',e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){console.log('ERROR',m.text().slice(0,170));errors.push(m.text().slice(0,150))}})
const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>16)
const state=()=>p.evaluate(()=>deep.ui.profile)
async function shot(id){
 const image=await p.screenshot({path:dir+id+'.png'})
 await sharp(image).resize(860).toFile('temp/deep-'+id+'.png')
}
const main=p.locator('main:not([hidden])')
const click=id=>main.locator('button[data-id="'+id+'"]').click()
const press=code=>p.keyboard.press(code)
async function interact(x,z,a,tip){
 await p.evaluate(v=>deep.pose(...v),[x,z,a,.1,3.06])
 await p.waitForFunction(t=>document.querySelector('main:not([hidden]) #interaction')?.textContent.includes(t),tip,{timeout:9000})
 await press('e')
}
const guide=async phrase=>{
 await p.waitForFunction(phrase=>document.querySelector('main:not([hidden]) .fieldguide')?.innerText.includes(phrase),phrase,{timeout:5000})
}
const mine=async(x,z,n)=>{
 await p.evaluate(([x,z])=>{deep.pose(x,z,0,-.15);deep.mine(true)},[x,z])
 await p.waitForFunction(n=>deep.ui.profile.mined===n,n,{timeout:5500})
 await p.evaluate(()=>deep.mine(false))
}
try{
 await p.goto('http://127.0.0.1:5173/?play')
 await ready()
 await guide('Mine malachite');await shot('guide')
 await p.mouse.click(800,450)
 await press('m');assert.equal(await p.evaluate(()=>deep.sound.musicOn),false)
 await press('m');assert.equal(await p.evaluate(()=>deep.sound.musicOn),true)
 await mine(-.3,14.72,1)
 await guide('Ore Exchange')
 await p.evaluate(()=>deep.pose(-1.4,10.9,0,-.12,4))
 await p.waitForTimeout(1050);await shot('arrows')
 await interact(-3,-6.25,0,'Sell ore')
 await guide('Outfitter')
 await interact(6,-6.91,0,'Outfitter')
 await click('close')
 await guide('Find a contract')
 await interact(2.23,-5.99,0,'Contracts')
 await click('order1');await click('close')
 await guide('Malachite')
 await p.waitForTimeout(350);await shot('board')
 // Switch to an isolated, explicitly unsaved preview of the second floor.
 await p.goto('http://127.0.0.1:5173/?tour')
 await ready();await p.mouse.click(807,460);await guide('Press Q')
 await shot('arrival')
 await press('q');await guide('Your first deep seam')
 await mine(.81,6.59,1);await guide('Local contracts')
 await interact(8.04,11.15,Math.PI,'Contracts')
 await main.locator('section').getByText(/Field guide complete/).waitFor({timeout:4000})
 await shot('complete')
 await click('order0')
 assert.equal((await state()).coins,69)
 await click('close')
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).zone,saveKey),0)
 assert.deepEqual(errors,[])
 console.log('Guidance, delivery, music, preview and bag passed.')
}finally{await b.close()}
