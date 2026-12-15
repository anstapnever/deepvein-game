import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bind,normalize,prefs,command,defaults,initialize,preset,instructions} from '../src/preferences.js'
test('Preset and controls respect limits when loading a damaged profile',()=>{
 const p=normalize({preset:-3,limit:144,master:401,sensY:-50,keys:{Digit2:'KeyW'}})
 assert.equal(p.master,100);assert.equal(p.limit,0);assert.equal(p.sensY,10)
 assert.equal(p.preset,0);assert.deepEqual(p.keys,{})
 assert.deepEqual(normalize(null),defaults())
 assert.equal(preset(2).scale,100)
})
test('Rebinding swaps duplicate keys, updates instructions and survives restoration',()=>{
 initialize({vendor:'nvidia'})
 assert.equal(prefs.preset,2)
 assert.equal(bind(prefs.keys,'Digit2','Escape'),false)
 bind(prefs.keys,'Digit2','KeyE')
 assert.equal(command('KeyE'),'Digit2');assert.equal(command('Digit2'),'KeyE')
 assert.equal(instructions('Press E to sell'),'Press 2 to sell')
 assert.deepEqual(normalize(JSON.parse(JSON.stringify(prefs))),prefs)
})
test('Motion blur defaults to on and respects a saved opt-out',()=>{
 assert.equal(defaults().blur,true)
 assert.equal(normalize(null).blur,true)
 assert.equal(normalize({master:65}).blur,true)
 assert.equal(normalize({blur:false}).blur,false)
})
