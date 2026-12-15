import {test} from 'node:test'
import assert from 'node:assert/strict'
import {orders,deliver,harvest,buy,restore,createProfile,inspect,sell,packs,loadCount,offer,priceFor,travel} from '../src/progression.js'

test('An inadequate pick leaves the rock and the pack untouched',()=>{
 const s=createProfile()
 assert.match(harvest(s,4).error,/Steel/)
 assert.deepEqual(s,createProfile())
 assert.equal(inspect(s,0).hits,4)
 assert.equal(inspect(s,1).hits,5)
})
test('Full pack, sale, purchases, no double credit and valid reload',()=>{
 const s=createProfile()
 for(let i=0;i<14;i++)harvest(s,1)
 assert.match(harvest(s,1).error,/Pack full/)
 assert.equal(loadCount(s),packs[0].capacity)
 assert.equal(offer(s),126)
 assert.equal(sell(s),126)
 assert.equal(sell(s),0)
 assert.equal(buy(s,'tool'),true)
 assert.equal(buy(s,'tool'),false)
 assert.equal(s.coins,44)
 assert.equal(inspect(s,0).hits,3)
 assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('Invalid slots and invalid JSON fall back safely',()=>{
 for(const data of ['{','null',JSON.stringify({...createProfile(),pack:19}),JSON.stringify({...createProfile(),ore:Array(40).fill(1)})])assert.deepEqual(restore(data),createProfile())
})
test('New saves keep base rates. Geodes have a hard pity limit',()=>{
 const s=createProfile();s.tool=1
 for(let i=0;i<44;i++){
  if(loadCount(s)===14)sell(s)
  const drop=harvest(s,i%8,()=>1)
  assert.equal(drop.geode,[23,43].includes(i))
 }
 assert.equal(s.geodes,2)
 assert.equal(priceFor(s,7),35)
})
test('Lift checks pick power and does not charge twice for a failed purchase',()=>{
 const s=createProfile();s.coins=541
 assert.equal(buy(s,'lift'),false)
 assert.equal(travel(s,1),false)
 assert.equal(buy(s,'tool'),true);assert.ok(buy(s,'pack')&&buy(s,'tool'));s.wins=1;assert.equal(buy(s,'lift'),true)
 assert.equal(s.coins,0);assert.equal(travel(s,1),true)
 assert.match(inspect(s,1).error,/reach/)
})

test('Contracts consume only the requested ore and replace just the completed entry',()=>{
 const s=createProfile()
 for(let i=0;i<3;i++)harvest(s,0)
 harvest(s,1)
 const before=orders(s)
 assert.equal(deliver(s,1),false)
 assert.equal(deliver(s,0).payout,24)
 assert.equal(deliver(s,0),false)
 assert.equal(offer(s),9)
 const after=orders(restore(JSON.stringify(s)))
 assert.notEqual(after[0].id,before[0].id)
 assert.deepEqual(after.slice(1),before.slice(1))
})

test('Descending with a single free slot does not overflow the pack',()=>{
 const s=createProfile()
 s.coins=541;s.wins=1
 assert.ok(buy(s,'tool')&&buy(s,'tool')&&buy(s,'pack'))
 for(let i=0;i<17;i++)harvest(s,1)
 assert.ok(buy(s,'lift')&&travel(s,1))
 assert.equal(harvest(s,13).quantity,1)
 assert.equal(loadCount(s),18)
 assert.match(harvest(s,13).error,/Pack full/)
 const loaded=restore(JSON.stringify(s))
 assert.deepEqual(loaded,s)
 assert.ok(travel(loaded,0))
 assert.equal(sell(loaded),175)
 assert.ok(travel(loaded,1))
 assert.equal(loaded.coins,175)
})
test('Old saves keep earned sales rates and ignore the retired egg counter',()=>{
 let s=Object.assign(createProfile(),{tool:2,pack:1,deepest:1})
 harvest(s,1)
 assert.ok(travel(s,1))
 for(let i=8;i<16;i++)assert.equal(harvest(s,i).quantity,2)
 assert.equal(priceFor(s,13),22)
 delete s.legacyRates
 const migrated=restore(JSON.stringify({...s,eggs:0}))
 assert.deepEqual(migrated,{...s,legacyRates:2})
 s=restore(JSON.stringify(migrated))
 assert.equal(priceFor(s,13),25)
 assert.equal(priceFor(s,1),9)
 assert.ok(travel(s,0))
 assert.equal(offer(s),9+2*(21+28+68+34+46+25+87+54))
})
