import {browser} from './machine.mjs'
import {preview} from 'vite'
import {createProfile,saveKey} from '../src/progression.js'
import {settingsKey} from '../src/preferences.js'
import assert from 'node:assert/strict'
const host=await preview({preview:{host:'127.0.0.1',port:4197,strictPort:true}})
const b=await browser()
const tag=process.argv[2]||'water'
try{
 for(const blur of [true,false]){
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.setDefaultTimeout(36000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,180))})
 const base='http://127.0.0.1:4197/'
 await p.goto(base)
 await p.evaluate(([k,s,o,blur])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(o,JSON.stringify({blur,limit:60}))},[saveKey,{...createProfile(),guide:31,zone:1,deepest:1,tool:2,pack:1,wins:1},settingsKey,blur])
 await p.goto(base+'?play')
 await p.waitForFunction(()=>window.deep?.frames.length>45)
 await p.mouse.click(820,411)
 await p.evaluate(()=>{deep.pose(0,1,0,-.24);window.orbit=[]})
 await p.waitForTimeout(450)
 await p.evaluate(()=>{
  let t=0,count=-1
  const rotate=()=>{
   const i=deep.frames.length
   if(i!==count){
    count=i
    const {camera,player}=deep
    orbit.push([camera.position.y,camera.rotation.x,player.position.y,deep.frames.at(-1),player.position.distanceTo(camera.position)])
    deep.aim((t++-10)*Math.PI/90,-.24)
   }
   if(t<181)requestAnimationFrame(rotate)
  }
  rotate()
 })
 for(const i of [13,57,107,148]){
  await p.waitForFunction(i=>orbit.length>i,i)
  await p.screenshot({path:'deliverables/recall/'+tag+(blur?'-on':'-off')+i+'.png'})
 }
 await p.waitForFunction(()=>orbit.length>=181)
 console.log(tag,blur,await p.evaluate(()=>[deep.player.position.toArray(),orbit[0].map((_,j)=>{
  let a=orbit.map(o=>o[j])
  return [Math.min(...a),Math.max(...a),Math.max(...a.slice(1).map((v,i)=>Math.abs(v-a[i])))]
 })]))
 assert.deepEqual(errors,[])
 await p.close()
 }
}finally{await b.close();await host.httpServer.close()}
