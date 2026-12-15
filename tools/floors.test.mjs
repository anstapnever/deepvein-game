import {test} from 'node:test'
import assert from 'node:assert/strict'
import {zones,tools,buy,restore,createProfile,travel,orders,track,harvest,deliver,loadCount,sell,offer,inspect} from '../src/progression.js'
import {objective,inReach,visited,stationPoint} from '../src/guide.js'

test('Lift requires the gate, tutorial respects the first sale and underground visit',()=>{
 const gate={x:-11,z:-7.02,kind:'lift'}
 assert.equal(inReach(gate,{x:-11,z:-4.52}),false)
 assert.equal(inReach(gate,stationPoint(gate)),true)
 assert.equal(inReach(gate,{x:-11,z:-7.38}),true)
 const s=createProfile()
 assert.equal(objective(s).id,1)
 harvest(s,1);assert.equal(objective(s).kind,'sell')
 sell(s);assert.equal(objective(s).kind,'shop')
 s.guide|=visited.shop;assert.equal(objective(s).kind,'orders')
 s.guide|=visited.orders;s.coins=541;assert.ok(buy(s,'tool')&&buy(s,'pack')&&buy(s,'tool'));s.wins=1
 assert.equal(objective(s).kind,'lift')
 assert.ok(buy(s,'lift')&&travel(s,1))
 assert.equal(objective(s).id,13)
 s.guide|=visited.scan|visited.rock
 assert.equal(objective(s).kind,'orders')
 s.guide|=visited.done
 assert.equal(objective(s),null)
})
test('Profiles written before tracking and tutorial fields retain their contents',()=>{
 const old=createProfile()
 old.coins=799;old.zone=old.deepest=1;old.tool=1;old.ore[13]=2
 for(const key of Object.keys(old))if(/^(tracked|mine[A-C]|guide|contract)/.test(key))delete old[key]
 const s=restore(JSON.stringify(old))
 for(const [k,v] of Object.entries(old))assert.deepEqual(s[k],v)
 assert.equal(s.guide,0)
})
test('All five floors have independent pins, ore deliveries and prices',()=>{
 const s=Object.assign(createProfile(),{coins:70000,tool:6,pack:5,wins:15})
 for(const {id} of zones){
  if(id)assert.ok(buy(s,'lift'))
  assert.ok(travel(s,id));track(s,id%3)
  for(const o of orders(s))assert.equal(Math.floor(o.id/8),id)
 }
 for(const {id} of zones){
  assert.ok(travel(s,id))
  const o=orders(s)[id%3]
  assert.ok(o.tracked)
  while(s.ore[o.id]<o.count)harvest(s,o.id)
  assert.equal(deliver(s,id%3).payout,o.payout)
  assert.ok(!orders(s)[id%3].tracked)
 }
 assert.equal(loadCount(s),0)
 assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('Every mineral and depth can be reached using only earned money',()=>{
 const s=createProfile()
 for(const {id,minPower} of zones){
  const earn=amount=>{
   while(s.coins<amount){
    for(let i=0;i<12;i++)harvest(s,s.zone*8)
    assert.ok(sell(s)>0)
   }
  }
  if(id){
   while(tools[s.tool].power<minPower){earn(tools[s.tool+1].cost);assert.ok(buy(s,'tool'))}
   earn(50000);assert.ok(buy(s,'pack'));s.wins|=1<<s.zone;assert.ok(buy(s,'lift'));assert.ok(travel(s,id))
  }
  while(s.tool<id+2){earn(tools[s.tool+1].cost);assert.ok(buy(s,'tool'))}
  for(let i=0;i<8;i++){
   assert.ok(inspect(s,id*8+i).hits)
   assert.ok(harvest(s,id*8+i).quantity)
   sell(s)
  }
 }
 assert.ok(s.discovered.every(Boolean))
})
