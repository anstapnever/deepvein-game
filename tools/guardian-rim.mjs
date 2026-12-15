import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {browser} from './machine.mjs'
const b=await browser()
const dir='temp/'
fs.mkdirSync(dir,{recursive:true})
const names=['quarry','mine','crystal','ice','lava']
try{
 for(const id of (process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4])){
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  p.setDefaultTimeout(14000)
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,350));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,360))})
  const shot=async name=>{
   const png=await p.screenshot({path:dir+name+'.png'})
   await sharp(png).resize(456).toFile('temp/g-'+name+'.jpg')
  }
  await p.goto('http://127.0.0.1:5173/?tour='+names[id])
  await p.waitForFunction(()=>window.deep?.frames.length>20,null,{timeout:42000})
  await p.evaluate(()=>deep.detailed)
  await p.mouse.click(920,414)
  await p.keyboard.press('b')
  await p.locator('button[data-id="start"]').click()
  await p.waitForFunction(()=>deep.duel.round?.time>1.03)
  const frames=[]
  await shot('wide'+id)
  for(let i=0;i<8;i++){
   await p.evaluate(i=>{
    const {player,duel}=deep
    const a=i*Math.PI/4
    player.position.x=12.35*Math.sin(a)
    player.position.z=duel.base+12.35*Math.cos(a)
    duel.round.life=100
   },i)
   await p.waitForTimeout(325)
   frames.push({input:await sharp(await p.screenshot()).resize(400,225).png().toBuffer(),left:i%4*400,top:Math.floor(i/4)*225})
  }
  await sharp({create:{width:1600,height:450,channels:3,background:'black'}}).composite(frames).jpeg().toFile('temp/g-rim'+id+'.jpg')
  console.log('Done',id,errors)
  await p.close()
 }
}finally{await b.close()}
