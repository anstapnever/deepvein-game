import test from 'node:test'
import assert from 'node:assert/strict'
import {createProfile,restore,redeemGeodes,win} from '../src/progression.js'

test('Redeem stored geodes together without touching sales, inventory or cooldowns',()=>{
 const s=restore(JSON.stringify({...createProfile(),coins:70,geodes:3,mined:26,lastGeode:24}))
 s.ore[2]=1
 const before=structuredClone(s)
 assert.equal(redeemGeodes(s),75)
 assert.deepEqual(s,{...before,geodes:0,coins:145,earned:75})
 const loaded=restore(JSON.stringify(s))
 assert.equal(redeemGeodes(loaded),0)
 assert.deepEqual(loaded,s)
})
test('Replaying the last guardian does not duplicate the reward',()=>{
 const s=Object.assign(createProfile(),{zone:4,deepest:4,wins:15})
 assert.ok(win(s));assert.equal(redeemGeodes(s),75)
 assert.equal(win(s),false);assert.equal(redeemGeodes(s),0)
})
