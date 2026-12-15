import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const b=await browser()
const dir='deliverables/preferences/'
fs.mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:1920,height:1080}})
p.setDefaultTimeout(12000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack?.slice(0,420))})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
const shot=async name=>{
 await p.waitForTimeout(440)
 const png=await p.screenshot({path:dir+name+'.png'})
 await sharp(png).resize(960).toFile('temp/g-'+name+'.jpg')
}
const ready=async()=>{await p.waitForFunction(()=>window.deep?.frames.length>10||document.querySelector('#loading')?.textContent.includes('error'),null,{timeout:60000});await p.evaluate(()=>deep.detailed)}
const key=code=>p.evaluate(code=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}))},code)
const click=selector=>p.locator(selector).evaluate(o=>o.click())
const action=id=>click('[data-id="'+id+'"]')
const pref=id=>click('[data-pref="'+id+'"]')
const change=(name,value)=>p.locator('[data-value="'+name+'"]').evaluate((el,v)=>{
 if(el.type==='checkbox')el.checked=v;else el.value=v
 el.dispatchEvent(new Event('input',{bubbles:true}))
},value)
const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('deepvein.settings.v1')))
try{
 await p.goto('http://127.0.0.1:5173/?tour=quarry',{waitUntil:'commit'})
 assert.ok(await p.evaluate(()=>window.virtualPointer&&Object.hasOwn(document,'pointerLockElement')))
 await ready()
 console.log('ready')
 await key('Escape');await shot('pause')
 await action('settings');await shot('graphics')
 await change('preset',0);await change('blur',true);await change('limit',60)
 await pref('tab1');await change('brightness',106);await change('fov',84);await shot('display')
 await pref('tab2');await change('music',51);await shot('audio')
 await pref('tab3');await change('sensX',76);await change('smooth',true);await shot('controls')
 await pref('keyDigit2');await key('KeyG')
 await pref('apply')
 assert.equal((await data()).keys.Digit2,'KeyG')
 await action('close')
 await key('KeyG')
 await p.waitForTimeout(1700)
 console.log('Low preset',await p.evaluate(()=>[deep.duel.slot,deep.camera.fov,document.querySelector('canvas').width]))
 assert.equal(await p.evaluate(()=>deep.duel.slot),2)
 assert.equal(await p.evaluate(()=>document.querySelector('canvas').width),1248)
 await shot('low')
 await p.reload({waitUntil:'commit'});await ready()
 assert.equal((await data()).music,51)
 await key('Escape');await action('settings')
 await pref('reset');await pref('apply')
 await action('close');await key('Digit2')
 await p.waitForTimeout(1150)
 assert.equal(await p.evaluate(()=>deep.duel.slot),2)
 assert.equal((await data()).music,100)
 await shot('restored')
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await p.waitForFunction(()=>!document.pointerLockElement)
 assert.deepEqual(errors,[])
 console.log('Settings, reset, reload, action key, pointer release passed.')
}finally{await b.close()}
