import {browser} from './machine.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createServer} from 'vite'
const deep=process.argv.find(v=>v==='ice'||v==='lava')
const mine=process.argv.includes('--mine')
const quarry=process.argv.includes('--quarry')
const server=await createServer({server:{port:5179,host:'127.0.0.1',strictPort:true}})
await server.listen()
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:768,height:432}})
 p.on('pageerror',e=>console.log(e.stack?.slice(0,440)))
 await p.goto('http://127.0.0.1:5179/?bake'+(deep?'&tour='+deep:mine?'&tour':quarry?'&quarry':''))
 await p.waitForFunction(()=>window.probeBytes?.length===6,null,{timeout:55000})
 const data=await p.evaluate(()=>probeBytes)
 const buf=Buffer.concat(data.map(str=>Buffer.from(str,'base64')))
 if(buf.length!==6*128*128*8) throw new Error('Bad reflection probe size')
 console.log('Reflection cube',buf.length)
 fs.writeFileSync('public/generated/'+(deep?(deep==='ice'?'glacial':'basalt'):mine?'pump':quarry?'yard':'shore')+'.bin.gz',gzipSync(buf,{level:9}))
}finally{await b.close();await server.close()}
