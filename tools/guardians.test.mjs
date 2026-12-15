import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createProfile,restore,cleared,buy,travel,requirements,win,gloves,armors,liftPrices,zones} from '../src/progression.js'
import {encounter,homeZ,courtRadius,courtPoint,toRim} from '../src/encounter.js'

test('A full orbit fits and attack guides reach the entire widened disc',()=>{
 for(let i=0;i<360;i++){
  const a=i*Math.PI/180,dx=Math.sin(a),dz=Math.cos(a)
  const [x,z]=courtPoint(dx*30,dz*30)
  assert.ok(Math.abs(Math.hypot(x,z)-(courtRadius-.65))<1e-6)
  const [u,v]=courtPoint(dx*7,homeZ+dz*7)
  assert.ok(Math.abs(Math.hypot(u,v-homeZ)-7)<1e-6)
  const length=toRim(1.1,homeZ,a)
  assert.ok(Math.abs(Math.hypot(1.1+dx*length,homeZ+dz*length)-courtRadius)<1e-6)
 }
})

test('Free movement crosses the former orbit and an empty cast cannot select a victim',()=>{
 assert.deepEqual(courtPoint(0,homeZ),[0,homeZ])
 const a=encounter({zone:2,glove:3,armor:3})
 for(let i=0;i<160;i++)a.step(1/60,{x:0,z:4},0,true,()=>({hit:null}))
 assert.equal(a.core.hp,a.core.max)
 assert.ok(a.shield&&a.adds.every(o=>o.hp===o.max))
 const selected=a.adds[2]
 for(let i=0;i<16;i++)a.step(1/60,{x:0,z:4},0,true,()=>({hit:selected}))
 assert.ok(selected.hp<selected.max)
 assert.equal(a.adds[0].hp,a.adds[0].max)
})

test('Each lift seal needs its own guardian, current tool and pack, then fare once',()=>{
 let s=createProfile()
 for(let z=0;z<4;z++){
  s.coins=80000
  assert.equal(buy(s,'lift'),false)
  assert.equal(s.coins,80000)
  while(s.tool<z+2)assert.ok(buy(s,'tool'))
  assert.ok(!buy(s,'tool'))
  assert.ok(!buy(s,'lift'))
  const noBag={...s}
  win(noBag);assert.ok(!buy(noBag,'lift'))
  assert.ok(buy(s,'pack'))
  assert.equal(buy(s,'pack'),false)
  assert.equal(requirements(s).length,1)
  assert.equal(buy(s,'lift'),false)
  win(s)
  s=restore(JSON.stringify(s))
  assert.ok(cleared(s))
  s.coins=liftPrices[z+1]-1
  assert.ok(!buy(s,'lift'));s.coins++
  assert.ok(buy(s,'lift'))
  assert.ok(travel(s,z+1))
  assert.equal(s.coins,0)
  assert.ok(!cleared(s))
 }
 assert.ok(win(s));assert.equal(s.geodes,3);assert.ok(!win(s));assert.equal(s.geodes,3)
 assert.ok(!buy(s,'lift'))
})
test('Existing profiles can revisit earned levels for free',()=>{
 const old=Object.assign(createProfile(),{deepest:3,zone:2,tool:4,pack:3,coins:450})
 delete old.glove;delete old.armor;delete old.wins
 const s=restore(JSON.stringify(old))
 assert.ok(travel(s,0)&&travel(s,3))
 assert.equal(s.coins,450);assert.equal(s.wins,0);assert.equal(s.glove,0)
})
test('One upgrade per tier, stronger casts and defense, no duplicated charges',()=>{
 const s=createProfile()
 for(let id=1;id<=5;id++){
  s.deepest=id-1
  s.coins=gloves[id].cost+armors[id].cost
  assert.ok(buy(s,'armor')&&buy(s,'glove'))
  assert.equal(s.coins,0);s.coins=99999
  assert.ok(!buy(s,'armor')&&!buy(s,'glove'))
  assert.equal(s.coins,99999)
  assert.ok(gloves[id].damage>gloves[id-1].damage&&gloves[id].rate>gloves[id-1].rate)
  assert.ok(armors[id].guard>armors[id-1].guard)
 }
 assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('All guardians punish inactivity, attack in distinct ways and allow victory by moving and jumping',()=>{
 for(const {id:zone} of zones){
  const s={zone,glove:zone+1,armor:zone+1}
  const passive=encounter(s)
  while(passive.state==='live'&&passive.time<60)passive.step(1/60,{x:0,z:4.9},0,false,()=>{})
  assert.equal(passive.state,'lost')
  for(const fps of [30,60,165]){
   const a=encounter(s)
   let x=0,sign=1,y=0,vy=0
   const types=new Set()
   while(a.time<55&&a.state==='live'){
    if(x*sign>4.45)sign=-sign
    x+=sign*6/fps
    for(const m of a.marks){
     types.add(m.kind)
     const d=Math.hypot(x-m.x,4.9-m.z)-m.r
     if(!y&&m.kind==='wave'&&d>1.8&&d<3.6)vy=5.96
    }
    if(a.adds.length)types.add(a.shield?'wards':'swarm')
    vy-=15.8/fps;y=Math.max(0,y+vy/fps)
    a.step(1/fps,{x,z:4.9},y,true,()=>({hit:a.adds[0]??a.core}))
   }
   assert.ok(types.has(['swarm','lane','wards','wave','wave'][zone]))
   assert.equal(a.state,'won',zone+' at '+fps)
  }
 }
})

test('Early guardians telegraph an interception, then leave the target fixed',()=>{
 for(const zone of [0,1,2])for(const fps of [30,60,165]){
  const a=encounter({zone,glove:zone+1,armor:zone+1})
  const run=()=>{const phase=a.time*10.5/9;return {x:9*Math.sin(phase),z:9*Math.cos(phase)}}
  while(a.attack<2)a.step(1/fps,run(),0,false,()=>{})
  const marks=a.marks.filter(m=>!m.triggered)
  assert.ok(marks.length&&marks.every(m=>m.delay>=.9))
  const snapshot=()=>marks.map(({x,z,angle,delay})=>[x,z,angle,delay])
  const target=snapshot()
  for(let i=0;i<fps*.6;i++)a.step(1/fps,{x:-8,z:-2},0,false,()=>{})
  assert.deepEqual(snapshot(),target)
 }
})

test('The same circular sprint cannot safely clear the first three levels',()=>{
 for(const zone of [0,1,2]){
  const a=encounter({zone,glove:zone+1,armor:zone+1})
  while(a.time<7){
   const angle=a.time*10.5/9
   a.step(1/60,{x:9*Math.sin(angle),z:9*Math.cos(angle)},0,true,()=>({hit:a.adds[0]??a.core}))
  }
  assert.ok(a.life>0&&a.life<100,'level '+(zone+1))
 }
})

test('One simultaneous burst gives one damage event and reports armor-adjusted damage',()=>{
 const a=encounter({zone:4,glove:0,armor:5})
 const p={x:0,z:5}
 for(let i=0;i<3;i++)a.marks.push({...p,r:1,kind:'pool',t:0,delay:.01})
 const losses=[]
 a.step(.02,p,0,false,type=>{if(type==='hurt')losses.push(a.loss)})
 assert.deepEqual(losses,[22])
 assert.equal(a.life,78)
})
