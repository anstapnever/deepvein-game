import * as T from 'three/webgpu'

// Paint the lettering and brass inlay into a single face on every floor.
export function liftSign(zone){
 const c=document.createElement('canvas')
 c.width=1280;c.height=320
 const ctx=c.getContext('2d')
 const gold='#ffcc79',last=zone===4
 const base=ctx.createLinearGradient(0,0,0,320)
 base.addColorStop(0,'#183b3c');base.addColorStop(1,'#071a21')
 ctx.fillStyle=base;ctx.fillRect(0,0,1280,320)
 ctx.strokeStyle=gold;ctx.lineWidth=6;ctx.strokeRect(10,10,1260,300)
 ctx.fillStyle=gold;ctx.font='bold 46px Segoe UI';ctx.letterSpacing='5px'
 ctx.fillText('SHAFT 0'+(zone+1),47,75)
 ctx.fillRect(345,55,890,3)
 ctx.font='bold 144px Georgia';ctx.textAlign='center';ctx.letterSpacing='3px'
 ctx.fillStyle='#fff1c9';ctx.fillText(last?'MINE LIFT':'NEXT LEVEL',640,244,950)
 for(const x of [94,1186]){
  ctx.lineWidth=16
  for(const y of [148,205]){
   ctx.beginPath();ctx.moveTo(x-42,y);ctx.lineTo(x,y+(last?-32:32));ctx.lineTo(x+42,y);ctx.stroke()
  }
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshBasicMaterial({map})
}
