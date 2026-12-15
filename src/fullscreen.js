import {prefs} from './preferences.js'

// Read the actual browser mode. Escape and browser controls can change it independently.
export function bindFullscreen(button,note,ready){
 function sync(){
  const full=!!document.fullscreenElement
  const label=full?'Exit fullscreen':'Fullscreen'
  const path=full?'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg><span>'+label+'</span>'
  button.setAttribute('aria-pressed',String(full))
  button.setAttribute('aria-label',label)
  note.textContent=''
 }
 button.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
   await ready
   prefs.fullscreen=!!document.fullscreenElement
   sync()
  }catch{note.textContent='Fullscreen unavailable here. Try F11 in your browser.'}
 }
 sync()
 document.addEventListener('fullscreenchange',sync)
 return ()=>document.removeEventListener('fullscreenchange',sync)
}
