import {chromium} from 'playwright-core'
import os from 'node:os'
export async function browser(channel='chrome'){
 const instance=await chromium.launch({channel,headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-extensions','--no-first-run','--no-default-browser-check','--disable-background-timer-throttling','--disable-renderer-backgrounding','--autoplay-policy=no-user-gesture-required']})
 // Never request native pointer capture or display changes from a background run.
 const newPage=instance.newPage.bind(instance)
 instance.newPage=async options=>{
  const page=await newPage(options)
  await page.addInitScript(()=>{
   let lock=null
   const set=value=>{
    if(value===lock)return
    lock=value
    queueMicrotask(()=>document.dispatchEvent(new Event('pointerlockchange')))
   }
   Object.defineProperty(document,'pointerLockElement',{get:()=>lock})
   Object.defineProperty(document,'exitPointerLock',{value:()=>set(null)})
   Object.defineProperty(Element.prototype,'requestPointerLock',{value:async function(){set(this)}})
   Object.defineProperty(Element.prototype,'requestFullscreen',{value:async()=>{throw Error('Fullscreen disabled in background checks')}})
   Object.defineProperty(window,'virtualPointer',{value:true})
  })
  return page
 }
 return instance
}
if(process.argv.includes('--check')){
 console.log('Free RAM',os.freemem()/os.totalmem())
 const b=await browser()
 try{
 const pg=await b.newPage()
 await pg.route('http://localhost/**',route=>route.fulfill({contentType:'text/html',body:'<canvas></canvas>'}))
 await pg.goto('http://localhost/')
 console.log(await pg.evaluate(async()=>{const gl=document.querySelector('canvas').getContext('webgl2'),r=gl.getExtension('WEBGL_debug_renderer_info')
 const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
 return [gl.getParameter(r.UNMASKED_RENDERER_WEBGL),a&&[a.info.vendor,a.info.architecture,a.info.device,a.info.description,a.info.isFallbackAdapter]]}))
 }finally{await b.close()}
}
