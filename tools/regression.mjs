import {browser} from './machine.mjs'
import assert from 'node:assert/strict'
import {createProfile,harvest,saveKey} from '../src/progression.js'
const browserInstance=await browser()
const page=await browserInstance.newPage({viewport:{width:1920,height:1080}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,260))})
const ready=()=>page.waitForFunction(()=>window.deep?.frames.length>12,null,{timeout:35000})
const pose=async(...a)=>{
 await page.evaluate(a=>deep.pose(...a),a)
 await page.waitForTimeout(240)
}
try{
 await page.goto('http://127.0.0.1:5173/?quarry');await ready()
 const s=createProfile()
 for(let i=0;i<3;i++)harvest(s,0)
 for(let i=0;i<11;i++)harvest(s,1)
 await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[saveKey,s])
 await page.reload();await ready()
 await page.mouse.click(777,555)
 await pose(-.3,14.72,0,-.22)
 assert.match(await page.locator('#interaction').textContent(),/Pack full/)
 await page.mouse.down();await page.waitForTimeout(550);await page.mouse.up()
 assert.equal(await page.evaluate(()=>deep.state()[0]),0)
 await pose(2.23,-5.7,0,0)
 await page.keyboard.press('e')
 await page.locator('button[data-id="order0"]').click({timeout:3000})
 assert.equal(await page.evaluate(()=>deep.ui.profile.coins),24)
 await page.locator('button[data-id="close"]').click()
 await pose(7.9,12.15,0,-.3)
 assert.match(await page.locator('#interaction').textContent(),/Steel Pickaxe/)
 await pose(14,-7.21,0,0);await page.keyboard.press('e')
 assert.equal(await page.evaluate(()=>deep.ui.paused),false)
 await page.keyboard.press('Tab')
 assert.equal(await page.locator('h1').textContent(),'Field pack')
 assert.match(await page.locator('header').textContent(),/Sunset Quarry/)
 await page.keyboard.press('Tab')
 await page.waitForTimeout(350)
 await page.keyboard.press('Escape')
 await page.waitForTimeout(300)
 assert.equal(await page.locator('h1').textContent(),'Paused')
 await page.locator('button[data-id="close"]').click()
 console.log('Full pack, order, locked ore, open yard and pause passed')
 for(const flag of ['?cave','?gl']){
  await page.goto('http://127.0.0.1:5173/'+(flag==='?gl'?'?play&gl':flag));await ready()
  const status=await page.evaluate(()=>[deep.gpu,deep.info(),!!deep.field])
  assert.equal(status[2],flag!=='?cave')
  console.log(flag,status)
 }
 assert.deepEqual(errors,[])
}finally{
 console.log('Errors',errors.slice(0,4))
 await browserInstance.close()
}
