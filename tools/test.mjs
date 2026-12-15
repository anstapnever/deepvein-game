import {browser} from './machine.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const b=await browser(),pg=await b.newPage({viewport:{width:1920,height:1080}})
const name=process.argv[2]||'first'
let size=0
pg.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,620)))
pg.on('console',e=>{if(e.type()!=='debug')console.log(e.text().slice(0,420))})
pg.on('response',r=>{size+=Number(r.headers()['content-length'])||0})
try{
 await pg.goto('http://127.0.0.1:5173/'+(process.argv[3]||'?play'))
 await pg.waitForFunction(()=>window.deep?.frames.length>16,null,{timeout:28000})
 await pg.waitForTimeout(1300)
 const file='devlog/progress/2026-12-15_stage'+(process.argv[3]?.includes('cave')?1:2)+'_'+name+'.png'
 const buf=await pg.screenshot({path:file,timeout:15000})
 await sharp(buf).resize(960).toFile('temp/'+name+'.png')
 console.log('size',size,await pg.evaluate(()=>[deep.info(),deep.gpu,deep.ready,deep.frames.length,deep.frames.slice(-6),deep.ground(-3,11)]))
}finally{await b.close()}
