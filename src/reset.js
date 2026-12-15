import {createProfile,saveKey} from './progression.js'

export function resetDialog(panel,expected,cancel){
 panel.innerHTML='<header><div class="overline">Deepvein · New game</div><h1 id="menuTitle">Reset progress?</h1></header>'+
  '<p>Start over in Sunset Quarry. Your coins, ore, equipment, contracts, victories and unlocked shafts will be erased from this browser.</p>'+
  '<p>Settings stay the same. This cannot be undone.</p><p role="alert"></p>'+
  '<button type="button" class="keepSave">Keep playing<span class="end"><kbd>Esc</kbd></span></button>'+
  '<button type="button" class="eraseSave">Reset and start over</button>'
 const keep=panel.querySelector('.keepSave'),erase=panel.querySelector('.eraseSave')
 keep.onclick=cancel
 keep.focus({preventScroll:true})
 erase.onclick=()=>{
  const error=panel.querySelector('[role=alert]')
  try{
   if(localStorage.getItem(saveKey)!==expected){
    error.textContent='Progress changed in another tab. Reload before starting over.'
    return
   }
   // Keep a fresh non-null snapshot so tabs opened without a save also see the change.
   localStorage.setItem(saveKey,JSON.stringify({...createProfile(),resetAt:Date.now()}))
  }catch{
   error.textContent='Storage is unavailable. Your progress has not been reset.'
   return
  }
  erase.disabled=true
  location.replace(location.pathname+'?play')
 }
}
