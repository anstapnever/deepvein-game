import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const b=await browser(),dir='deliverables/lamp/'
const gl=process.argv.includes('--gl')
const label=gl?'webgl':'after'
fs.mkdirSync(dir,{recursive:true})
try{
 for(const blur of [true,false]){
  const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[]
  p.on('pageerror',e=>{console.log(e.stack?.slice(0,300));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))})
  p.setDefaultTimeout(55000)
  await p.addInitScript(blur=>localStorage.setItem('deepvein.settings.v1',JSON.stringify({blur,post:2})),blur)
  await p.goto('http://127.0.0.1:5173/?tour=quarry&capture'+(gl?'&gl':''))
  await p.waitForFunction(()=>window.deep?.frame)
  await p.evaluate(async()=>{
   await deep.detailed
   let i=1
   window.drawTest=async (x,z,yaw,pitch,n=28,rotate=0,front=false)=>{
    deep.pose(x,z,yaw,pitch,3.5)
    if(front)deep.player.rotation.y+=Math.PI
    for(let j=0;j<n;j++){
     deep.aim(yaw+rotate*(j-n+1),pitch)
     deep.frame(i++)
     if(!(j%3))await new Promise(requestAnimationFrame)
    }
   }
  })
  const views=[[6.4,4.56,-1.57,-.12],[1,6.39,.01,-.29],[1,6.39,.01,-.29,18,.008],[6.4,4.56,-1.57,-.12,28,0,true]]
  for(const [idx,view] of views.entries()){
   await p.evaluate(args=>window.drawTest(...args),view)
   const name='yard-'+label+'-'+(blur?'blur':'still')+idx
   const png=await p.screenshot({path:dir+name+'.png'})
   await sharp(png).resize(1100).toFile('temp/g-'+name+'.jpg')
   if(idx===0){
    // A narrow trail marker used to smear across a third of this ground patch while idle.
    const patch=await sharp(png).extract({left:972,top:725,width:135,height:209}).greyscale().raw().toBuffer()
    const bright=patch.filter(x=>x>150).length
    console.log(name,bright)
    assert.ok(bright<2300&&patch.some(x=>x>60),'Smeared or missing quarry floor')
   }
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await b.close()}
