// Chrome reserves Ctrl+W outside DOM fullscreen. Register before the first
// movement key: an immediate Ctrl+W can race a newly installed listener.
let playing=false,requested=false,failed=false,grace=0
const down=new Set()
function confirmClose(event){
 if(!playing||(!down.size&&performance.now()>=grace))return
 event.preventDefault()
 event.returnValue=true
 reset()
}
function reset(){
 grace=0
 down.clear()
}
function syncKeyboard(){
 const keyboard=navigator.keyboard
 if(!keyboard?.lock||!keyboard.unlock)return
 if(!document.fullscreenElement)failed=false
 if(!playing||!document.fullscreenElement){
  if(requested)keyboard.unlock()
  requested=false
  return
 }
 if(requested||failed)return
 requested=true
 keyboard.lock(['KeyW']).catch(()=>{
  // Permission declined or embedded game. Keep the normal exit prompt.
  if(requested){requested=false;failed=true}
 })
}
export function protectRun(active){
 playing=active
 if(active)addEventListener('beforeunload',confirmClose)
 else{
  reset()
  removeEventListener('beforeunload',confirmClose)
 }
 syncKeyboard()
}
document.addEventListener('fullscreenchange',syncKeyboard)
addEventListener('blur',reset)
addEventListener('pagehide',reset)
addEventListener('keydown',e=>{
 if(!playing)return
 if(e.code==='ControlLeft'||e.code==='ControlRight')down.add(e.code)
 if(e.ctrlKey&&e.code==='KeyW')e.preventDefault()
},true)
addEventListener('keyup',e=>{
 // Chrome can deliver Ctrl-up just before it starts closing the tab.
 if(down.delete(e.code)&&!down.size)grace=performance.now()+300
},true)
