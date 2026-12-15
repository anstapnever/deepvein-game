import {browser} from './machine.mjs'
import {preview} from 'vite'
import {createProfile,saveKey} from '../src/progression.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const live=process.argv[2]
const a=live||'http://127.0.0.1:4192/',b='http://127.0.0.1:4193/'
const hosts=[]
for(const port of live?[4193]:[4192,4193])hosts.push(await preview({preview:{host:'127.0.0.1',port,strictPort:true}}))
const browser1=await browser()
try{
 const p=await browser1.newPage({viewport:{width:1920,height:1080}})
 const dir='deliverables/release/'
 fs.mkdirSync(dir,{recursive:true})
 const snap=async name=>{const buf=await p.screenshot({path:dir+name+'.png'});await sharp(buf).resize(800).toFile('temp/'+name+'.jpg')}
 const seed={...createProfile(),zone:2,deepest:3,coins:4950,wins:7,mined:46,guide:31,tool:2,glove:1}
 seed.ore[0]=3
 const set=s=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,s])
 const get=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
 await p.goto(a)
 await set(seed)
 await p.reload()
 await p.locator('#files').click()
 await p.locator('#downloadSave').waitFor()
 await p.locator('section[data-menu=files]').evaluate(s=>Promise.all(s.getAnimations().map(a=>a.finished)))
 await p.waitForTimeout(500)
 await snap('save-files')
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#downloadSave').click()])
 const file='temp/transfer-save.json'
 await download.saveAs(file)
 assert.deepEqual(JSON.parse(fs.readFileSync(file)),seed)
 await p.goto(b)
 await p.locator('#embark').waitFor()
 await snap('start-menu')
 assert.equal(await get(),null)
 await p.locator('#files').click()
 const input=p.locator('[data-menu=files] input')
 await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":1,"coins":42}')})
 await p.getByText(/Choose a valid/).waitFor()
 assert.equal(await get(),null)
 await input.setInputFiles(file)
 await p.getByText('Load this save').waitFor()
 assert.equal(await get(),null)
 await p.locator('#applySave').click()
 await p.getByText('Continue',{exact:true}).waitFor()
 assert.deepEqual(await get(),seed)
 await p.locator('#files').click()
 await input.setInputFiles(file)
 await p.getByText('Replace local save').waitFor()
 await set({...seed,coins:5000})
 await p.locator('#applySave').click()
 await p.getByText(/Progress changed/).waitFor()
 assert.equal((await get()).coins,5000)
 console.log('Save transferred between origins, invalid data and stale overwrite rejected')
}finally{await browser1.close();for(const h of hosts)await h.close()}
