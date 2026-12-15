import test from 'node:test'
import assert from 'node:assert/strict'
import {buy,sellUpgrade,tradeIn,travel,createProfile,restore,gloves,armors,tools,packs} from '../src/progression.js'
for(const [type,items] of Object.entries({glove:gloves,armor:armors,tool:tools,pack:packs})){
 test(type+' sells a single tier, preserves shafts and does not pay twice',()=>{
  let s=Object.assign(createProfile(),{deepest:4,wins:31,coins:100000,zone:4})
  for(let i=1;i<items.length;i++)assert.ok(buy(s,type))
  for(let i=items.length-1;i>0;i--){
   const balance=s.coins
   s=restore(JSON.stringify(s))
   assert.ok(sellUpgrade(s,type,i))
   assert.equal(s[type],i-1)
   assert.equal(s.coins,balance+items[i].cost)
   assert.equal(s.wins,31)
   assert.ok(!sellUpgrade(s,type,i))
   assert.ok(buy(s,type));assert.equal(s.coins,balance)
   assert.ok(sellUpgrade(s,type,i))
  }
  assert.equal(s.coins,100000)
  assert.ok(!sellUpgrade(s,type,0))
  assert.ok(travel(s,0)&&travel(s,4))
  assert.ok(!sellUpgrade(s,'lift',4))
 })
}
test('A pack downgrade cannot discard ore or corrupt a save',()=>{
 const s=Object.assign(createProfile(),{pack:1})
 s.ore[1]=17
 assert.equal(tradeIn(s,'pack').excess,3)
 assert.equal(sellUpgrade(s,'pack',1),false)
 assert.deepEqual(restore(JSON.stringify(s)),s)
 s.ore[1]=14
 assert.ok(sellUpgrade(s,'pack',1))
 assert.equal(s.ore[1],14)
})
test('Older saves recover prices and repurchases record their actual new cost',()=>{
 const s=Object.assign(createProfile(),{glove:5,deepest:4})
 delete s.legacyRates
 for(const key of Object.keys(s))if(key.startsWith('paid_'))delete s[key]
 const x=restore(JSON.stringify(s))
 assert.equal(tradeIn(x,'glove').price,14500)
 assert.ok(sellUpgrade(x,'glove',5))
 assert.ok(buy(x,'glove'))
 assert.equal(tradeIn(restore(JSON.stringify(x)),'glove').price,12000)
})
