import {browser} from './machine.mjs'
import sharp from 'sharp'
const b=await browser(),p=await b.newPage({viewport:{width:1280,height:800}})
p.on('pageerror',e=>console.log(e.message.slice(0,350)))
try{
await p.goto('http://127.0.0.1:5173/?cave')
await p.waitForFunction(()=>window.deep?.frames.length>20)
console.log(await p.evaluate(()=>{
 const {player,camera,actions}=deep;const bs=[]
 player.traverse(o=>{if(o.isBone&&/Hips|RightArm|RightForeArm|RightHand$|RightFoot|Head$/.test(o.name))bs.push([o.name,o.getWorldPosition(o.position.clone()).sub(player.position).toArray().map(v=>v.toFixed(2))])})
 return [bs,deep.state(),actions.Idle.getClip().tracks.length]}))
for(const [i,f] of [[0,'Idle'],[1,'Run'],[2,'Mine']]){
 await p.evaluate(i=>{deep.pose(-3.5,8,0,-.22,2.6);deep.key.clear();if(i===1){deep.key.add('KeyW');deep.key.add('ShiftLeft')}if(i===2){deep.pose(-4.73,5.89,0,-.35,2.6);deep.mine(true)}},i)
 await p.waitForTimeout(i===1?330:i===2?190:900)
 await sharp(await p.screenshot()).resize(700).toFile('temp/'+f+'.png')
}
}finally{await b.close()}
