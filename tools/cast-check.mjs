import {browser} from './machine.mjs'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {aimForTest} from './aim-input.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import os from 'node:os'
const host=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const dir='deliverables/action/'
fs.mkdirSync(dir,{recursive:true})
try{
 for(const floor of process.argv.slice(2)){
  if(os.freemem()<os.totalmem()*.1)throw Error('Memory limit before '+floor)
  const b=await browser()
  const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[]
  try{
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript('window.aimAtTarget='+aimForTest.toString())
   await p.goto('http://127.0.0.1:4173/?tour='+floor+'&capture')
   await p.waitForFunction(()=>window.deep?.frame,null,{timeout:55000})
   await p.evaluate(()=>deep.detailed)
   await p.mouse.click(850,500)
   await p.keyboard.press('b')
   await p.locator('[data-id=start]').click()
   await p.evaluate(()=>{
    let i=0,sign=1
    window.frameUntil=async until=>{
     const {duel,key,player}=deep
     for(;i<until&&duel.round?.state==='live';i++){
      const a=duel.round,p=player.position,z=p.z-duel.base
      if(sign*p.x>4.6)sign=-sign
      key.clear();key.add(sign>0?'KeyD':'KeyA')
      if(a.time>3.2&&a.time<9.3)key.add('ShiftLeft')
      if(Math.hypot(p.x,z+3.8)<7.8)key.add('KeyS')
      if(Math.hypot(p.x,z+3.8)>10.2)key.add('KeyW')
      for(const m of a.marks)if(m.kind==='wave'){
       const d=Math.hypot(p.x-m.x,z-m.z)-m.r
       if(d>1.8&&d<3.6)key.add('Space')
      }
      aimAtTarget();deep.mine(true);deep.frame(i)
      if(i%5===0)await new Promise(requestAnimationFrame)
     }
     const a=duel.round
     return [a?.state,a?.life,a?.time,a?.attack]
    }
   })
   const target={quarry:301,mine:279,crystal:275,ice:279,lava:380}[floor]
   await p.evaluate(i=>frameUntil(i),target)
   const png=await p.screenshot({path:dir+floor+'.png'})
   await sharp(png).resize(960).toFile('temp/g-publish-'+floor+'.jpg')
   const result=await p.evaluate(()=>frameUntil(2100))
   console.log(floor,result)
   assert.deepEqual(errors,[])
   assert.equal(result[0],'won')
  }finally{await b.close()}
 }
}finally{await host.close()}
