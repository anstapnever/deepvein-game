import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
try{
 await p.goto('http://127.0.0.1:5173/?play')
 const ready=()=>p.waitForFunction(()=>window.deep?.frames.length>15)
 await ready()
 await p.mouse.click(900,540)
 await p.waitForFunction(()=>!!document.pointerLockElement)
 const go=async(step)=>p.evaluate(async step=>{
  const {key,player,field,aim,ui}=deep
  const pos=player.position,n=typeof step==='number'?field.nodes[step]:null
  const {x,z}=n?n.position:{x:step[0],z:step[1]}
  const start=performance.now()
  const frame=()=>new Promise(requestAnimationFrame)
  key.add('KeyW')
  try{
   while(true){
    const dx=x-pos.x,dz=z-pos.z
    aim(Math.atan2(dx,-dz),-.225)
    if(Math.hypot(dx,dz)<(n?1.31:.17))break
    if(performance.now()-start>3800)throw Error('Blocked '+step+' from '+pos.toArray())
    await frame()
   }
  }finally{key.clear()}
  await frame()
  return [step,ui.profile.mined,document.querySelector('#interaction').textContent]
 },step)
 const started=Date.now()
 for(const step of [0,1,5,7,11,4,10,9,8,3,2,[-3,7],[-2,1],31,[-1,-3],32,33]){
  console.log(await go(step))
  if(typeof step!=='number')continue
  await p.mouse.down()
  await p.waitForFunction(i=>deep.field.nodes[i].rest>0,step,{timeout:3400})
  await p.mouse.up()
 }
 await go([0,-4]);await go([-3,-5.6])
 const profile=()=>p.evaluate(()=>deep.ui.profile)
 const initial=await profile()
 assert.equal(initial.mined,14)
 assert.equal(initial.ore.reduce((a,n)=>a+n,0),14)
 await p.keyboard.press('e')
 const sold=await profile()
 assert.equal(sold.sales,1);assert.ok(sold.coins>=82)
 const seconds=(Date.now()-started)/1000
 await go([6,-5.8]);await p.keyboard.press('e')
 await p.locator('button[data-id="tool"]').click({timeout:2000})
 const upgraded=await profile()
 assert.equal(upgraded.tool,1)
 assert.equal(upgraded.coins,sold.coins-82)
 await p.reload();await ready()
 assert.deepEqual(await profile(),upgraded)
 await p.keyboard.press('Tab')
 assert.equal(await p.locator('h1').textContent(),'Field pack')
 await p.keyboard.press('Tab')
 await p.keyboard.press('F1')
 assert.equal(await p.locator('aside').isVisible(),false)
 await p.keyboard.press('F1')
 assert.equal(await p.locator('aside').isVisible(),true)
 assert.deepEqual(errors,[])
 const result={seconds,sold:sold.coins,tool:upgraded.tool,after:upgraded.coins,restored:true}
 console.log(result)
 fs.writeFileSync('temp/journey.json',JSON.stringify(result,null,2))
}finally{console.log(errors);await b.close()}
