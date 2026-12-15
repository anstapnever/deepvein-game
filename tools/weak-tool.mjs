import {browser} from './machine.mjs'
import {createProfile,inspect,tools,minerals} from '../src/progression.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
for(const m of minerals){
 const s=Object.assign(createProfile(),{zone:m.zone})
 const required=inspect(s,m.id).required
 if(m.hardness===1){assert.equal(required,undefined);continue}
 assert.equal(required,tools.find(t=>t.power>=m.hardness))
 s.tool=required.id
 assert.ok(inspect(s,m.id).hits)
 s.tool=0;s.ore[0]=14
 assert.equal(inspect(s,m.id).required,undefined)
}
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5173/?capture')
 await p.waitForFunction(()=>window.deep?.frame,null,{timeout:45000})
 await p.mouse.click(840,442)
 await p.evaluate(async()=>{
  await deep.detailed
  await deep.sound.enable()
  const rebound=deep.sound.rebound
  window.count=0
  deep.sound.rebound=(...args)=>{count++;rebound(...args)}
  let i=0
  window.run=async n=>{while(n--){await new Promise(requestAnimationFrame);deep.frame(i++)}}
  await run(4)
  deep.pose(7.9,12.15,0,-.21,3.2)
  await run(35)
 })
 const run=n=>p.evaluate(n=>run(n),n)
 const state=()=>p.evaluate(()=>[count,deep.ui.profile.mined,deep.state()[0],deep.field.nodes.find(n=>n.id===4).damage])
 assert.match(await p.locator('#interaction').textContent(),/Jasper.*Steel Pickaxe/)
 assert.deepEqual(await state(),[0,0,0,0])
 await p.mouse.down()
 await run(23)
 await p.waitForTimeout(320)
 const dir='deliverables/interface/'
 fs.mkdirSync(dir,{recursive:true})
 const img=await p.screenshot({path:dir+'too-hard.png'})
 await sharp(img).resize(1060).toFile('temp/ui-hard.png')
 assert.match(await p.locator('#toast').innerText(),/too hard.*Steel Pickaxe.*Outfitter.*82/s)
 await run(95)
 await p.mouse.up()
 assert.deepEqual(await state(),[1,0,0,0])
 await p.mouse.click(870,420)
 await run(42)
 assert.deepEqual(await state(),[2,0,0,0])
 await p.evaluate(()=>{deep.ui.profile.coins=82;deep.pose(6,-6.91,0,0)})
 await run(12)
 await p.keyboard.press('e')
 await p.locator('button[data-id="tool"]').click({timeout:4000})
 await p.locator('button[data-id="close"]').click({timeout:4000})
 await p.evaluate(()=>deep.pose(7.9,12.15,0,-.21))
 await run(76)
 assert.match(await p.locator('#interaction').textContent(),/Hold LMB/)
 await p.mouse.down()
 await run(165)
 await p.mouse.up()
 const result=await state()
 assert.equal(result[0],2)
 assert.equal(result[1],1)
 const pcm=await p.evaluate(async()=>{
  const buffer=await deep.sound.render()
  const samples=buffer.getChannelData(0).subarray(0,48000*7)
  const bytes=new Uint8Array(samples.buffer,0,samples.byteLength)
  let s=''
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(s)
 })
 fs.writeFileSync('temp/weak.f32',Buffer.from(pcm,'base64'))
 assert.deepEqual(errors,[])
 console.log('All minerals checked. Two blocked attempts, no damage. Bought steel and mined Jasper.',result)
}finally{await b.close()}
