// Test harness only. Feed camera angles like a player tracking the selected object.
export function aimForTest(){
 const {duel,player}=deep,a=duel.round
 if(!a||a.state!=='live')return
 const o=a.adds.find(o=>o.shield)||a.core,p=player.position
 const dx=o.x-p.x,dz=o.z+duel.base-p.z
 const dist=Math.max(1,Math.hypot(dx,dz))
 const yaw=Math.atan2(dx,-dz)-Math.asin(.84/dist)
 const pitch=Math.atan2(o.y+duel.height-p.y-2.16,Math.sqrt(dist*dist-.84*.84))
 deep.aim(yaw,pitch)
}
