import {browser} from './machine.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await browser()
const dir='deliverables/depths/'
fs.mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:1920,height:1080}})
const errors=[]
p.setDefaultTimeout(45000)
p.on('pageerror',e=>{console.log('EXCEPTION',e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){console.log('ERROR',m.text().slice(0,170));errors.push(m.text().slice(0,150))}})
const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>16)
async function shot(id){
 const image=await p.screenshot({path:dir+id+'.png'})
 await sharp(image).resize(880).toFile('temp/deep-'+id+'.png')
}
try{
 for(const [zone,id] of ['crystal','ice','lava'].entries()){
  await p.goto('http://127.0.0.1:5173/?tour='+id)
  await ready();await p.evaluate(()=>deep.detailed)
  await p.mouse.click(930,466);await p.keyboard.press('F1')
  await p.waitForTimeout(480)
  await shot('view-'+id)
  await p.evaluate(zone=>{
   if(zone===0)deep.pose(-.79,3.15,.29,.103,2.95)
   if(zone===1)deep.pose(-2.87,4.34,.5,-.062,3.63)
   if(zone===2)deep.pose(0,2.97,-1.07,-.13,3.25)
  },zone)
  await p.waitForTimeout(870)
  await shot('detail-'+id)
  console.log(id,await p.evaluate(()=>deep.info()))
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
