import test from 'node:test'
import assert from 'node:assert/strict'
import {encounter,trigger} from '../src/encounter.js'
import {gloves} from '../src/progression.js'

test('A held trigger maintains the original DPS budget across refresh rates',()=>{
 for(const fps of [20,30,60,144,165]){
  for(const g of gloves){
   const ready=trigger()
   let count=0
   for(let i=0;i<fps*10;i++)if(ready(1/fps,true,g.rate))count++
   assert.equal(count,10*g.rate)
   const previous=[25,42,73.5,124,193.5,305][g.id]
   assert.ok(Math.abs(g.damage*g.rate/previous-1)<.003)
   assert.ok(g.damage<[10,14,21,31,43,61][g.id])
   for(let i=0;i<fps;i++)assert.ok(!ready(1/fps,false,g.rate))
   assert.ok(ready(1/fps,true,g.rate))
   assert.ok(!ready(1/fps,true,g.rate))
  }
 }
})
test('No damage through wards, even on continuous fire',()=>{
 const a=encounter({zone:2,glove:3,armor:3})
 for(let i=0;i<100;i++)a.step(1/60,{x:0,z:5},0,false,()=>{})
 const before=a.core.hp
 for(let i=0;i<120;i++)a.step(1/60,{x:0,z:5},0,true,()=>({hit:a.core}))
 assert.equal(a.core.hp,before)
 assert.equal(a.confirm,0)
})
