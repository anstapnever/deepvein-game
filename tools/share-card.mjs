import {browser} from './machine.mjs'
import {preview} from 'vite'
import fs from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:4199,strictPort:true}})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
 await p.goto('http://127.0.0.1:4199/')
 await p.waitForSelector('#embark')
 await p.evaluate(async()=>{const img=new Image();img.src='/gallery.webp';await img.decode();await document.fonts.ready})
 await p.addStyleTag({content:`
 #entrance .splash{top:48%;left:2.2vw;gap:3.7vh}
 #entrance .launchers,#entrance .expand,#entrance .local-note,#entrance .embers{display:none}
 #entrance .splash:after{content:'FIVE SHAFTS   ·   FIVE GUARDIANS';color:#f4cc91;font:500 15px "Segoe UI",sans-serif;letter-spacing:3.4px}
 #entrance .seal{width:14vw}
 `})
 fs.mkdirSync('public/assets',{recursive:true})
 await p.screenshot({path:'public/assets/deepvein.jpg',quality:93})
}finally{await b.close();await server.close()}
