import './quarry.css'
import './title.css'
import {saveFiles} from './saveFiles.js'
import {resetDialog} from './reset.js'
import {bindFullscreen} from './fullscreen.js'
import {restore,zones,saveKey} from './progression.js'
import {initialize,prefs,shown,instructions} from './preferences.js'
import {settingsPanel} from './settings.js'

const params=new URLSearchParams(location.search)
// Only the regular entry point needs a lobby. Explicit test and photo routes open their scene.
const direct=['tour','capture','bake','quarry','cave','play'].some(k=>params.has(k))
if(direct)await import('./scene.js')
else await lobby()

async function lobby(){
 const loading=document.getElementById('loading')
 loading.hidden=true
 const home=document.createElement('main')
 home.id='entrance'
 document.body.append(home)
 let saved=null
 try{saved=localStorage.getItem(saveKey)}catch{}
 const profile=restore(saved)
 const returning=!!(profile.mined||profile.deepest||profile.earned||profile.wins||profile.guide||profile.tool||profile.pack||profile.coins)
 const zone=zones[profile.zone]
 const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>'
 const gem=`<svg viewBox="0 0 210 108" fill="none" stroke="currentColor" aria-hidden="true" class="seal">
 <defs><linearGradient id="amber" x1=".1" y1=".1" x2=".5" y2="1"><stop stop-color="#fff3bb"/><stop offset=".65" stop-color="#f0b970"/><stop offset="1" stop-color="#ae603a"/></linearGradient></defs>
 <g opacity=".68"><path d="M20 73H65L105 98 145 73H190M57 82H70L105 104 140 82H153M67 67a38 38 0 1 1 76 0"/>
 <path d="${Array.from({length:23},(_,i)=>{const a=(i-11)*Math.PI/24,r=i%3===2?55:47;return 'M'+(105+42*Math.sin(a))+' '+(56-42*Math.cos(a))+'L'+(105+r*Math.sin(a))+' '+(56-r*Math.cos(a))}).join('')}"/></g>
 <g stroke-width="1.65" stroke-linejoin="round"><path d="M105 15 124 43 118 77 105 90 92 77 86 43Z" fill="#182129"/><path d="M105 15 100 44 105 90 114 44Z" fill="url(#amber)"/>
 <path d="M86 43 100 44 114 44 124 43M92 77 69 63 62 40 82 52Z M118 77 141 63 148 40 128 52Z"/>
 <path d="M64 42 89 72 73 61ZM146 42 121 72 137 61Z" fill="#cd904f"/></g>
 <path d="M39 62h15m-8-8v16m110-8h15m-7-8v16"/></svg>`
 home.innerHTML=`<div class="vista"></div><div class="embers" aria-hidden="true"></div>
 <div class="splash">
  <div class="wordmark">${gem}<h1>Deepvein</h1><div class="filigree"><i></i><b></b><i></i></div></div>
  <div class="launchers">
   <button id="embark"><span>${returning?'Continue':'Play'}</span>${icon('M3 12H21M14 5l7 7-7 7')}</button>
   ${returning?'<div class="resume-at">Shaft '+String(zone.id+1).padStart(2,'0')+' &nbsp; · &nbsp; '+zone.name+'</div>':''}
   <button id="primer">${icon('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1M5 13l4 1m6 0 4-1')}How to play</button>
   <button id="tune">${icon('M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 4h4v4H6zM14 10h4v4h-4zM8 16h4v4H8z')}Settings</button>
   ${returning?'<button id="newRun">Reset progress</button>':''}
  </div>
 </div>
 <button class="expand"></button>
 <button id="files" class="local-note">${icon('M3 4h14l4 4v12H3zM8 4v6h8V4M8 20v-6h8v6')}Save files <span>· &nbsp; Stored in this browser</span></button>
 <div class="welcome-status" role="status"></div>
 <div class="desktop-link"><span>Play on desktop with a keyboard and mouse.</span>
  <button id="copyLink">Copy game link</button><input hidden aria-label="Game link" readonly>
 </div>
 <div id="shade" hidden><section role="dialog" aria-modal="true" aria-labelledby="menuTitle" tabindex="-1"></section></div>`
 const el=q=>home.querySelector(q),panel=el('section'),shade=el('#shade'),expand=el('.expand')
 const copy=el('#copyLink')
 copy.onclick=async()=>{
  const url=new URL('/',location.href).href
  try{
   await navigator.clipboard.writeText(url)
   copy.textContent='Link copied'
   setTimeout(()=>copy.textContent='Copy game link',2500)
  }catch{
   const input=el('.desktop-link input')
   copy.hidden=true;input.hidden=false;input.value=url;input.focus();input.select()
  }
 }
 const motes=el('.embers')
 for(let i=0;i<38;i++){
  const dot=document.createElement('i')
  dot.style.cssText='left:'+((i*61)%100)+'%;top:'+((i*23)%100)+'%;animation-delay:-'+(i*.435)+'s;animation-duration:'+(6+(i%8))+'s'
  motes.append(dot)
 }
 let mode='',focus,starting=false
 function close(){
  shade.hidden=true;mode=''
  el('.splash').inert=expand.inert=false
  el('#files').inert=false
  focus?.focus({preventScroll:true})
 }
 function open(tab,button){
  mode=tab;focus=button
  el('#files').inert=true
  el('.splash').inert=expand.inert=true
  shade.hidden=false;panel.dataset.menu=tab;panel.scrollTop=0
  panel.focus({preventScroll:true})
 }
 const settings=settingsPanel(panel,close)
 const note=el('.welcome-status')
 const detect=async()=>{
  let adapter
  try{adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})}catch{}
  initialize(adapter?.info)
 }
 const ready=detect()
 const detach=bindFullscreen(expand,note,ready)
 el('#files').onclick=e=>{if(!starting){open('files',e.currentTarget);saveFiles(panel,saved,close)}}
 if(returning)el('#newRun').onclick=e=>{
  if(starting)return
  open('reset',e.currentTarget)
  resetDialog(panel,saved,close)
 }
 el('#tune').onclick=async e=>{const button=e.currentTarget;await ready;if(!starting){open('settings',button);settings.open()}}
 el('#primer').onclick=async e=>{
  const button=e.currentTarget;await ready;if(starting)return
  open('guide',button)
  const row=(k,t)=>'<div class="manual"><kbd>'+k+'</kbd>'+t+'</div>'
  panel.innerHTML='<div class="overline">Field guide</div><h1 id="menuTitle">How to play</h1>'+
   '<p>Follow the gold arrows to malachite. Face the seam and hold the left mouse button. Sell your ore at the exchange or fill orders at the contract board.</p>'+
   row(instructions('WASD'),'Move')+row('Mouse','Look around and aim')+row(shown('ShiftLeft')+' / '+shown('Space'),'Sprint / Jump')+
   row(shown('Digit1')+' / '+shown('Digit2'),'Pickaxe / Gauntlet')+row('Hold LMB','Mine or fire')+row(shown('KeyE'),'Interact')+row(shown('KeyQ'),'Scan for ore')+row(shown('KeyB'),'Challenge a guardian')+
   '<p>Upgrade your pickaxe and pack, defeat the guardian and pay the lift fare to descend. The gauntlet fires where you aim. Step out of red marks and jump over rings.</p><footer><button data-pref="back">Back <kbd>Esc</kbd></button></footer>'
 }
 shade.onclick=e=>{
  if(e.target===shade){close();return}
  const id=e.target.closest('button')?.dataset.pref
  if(id)settings.click(id)
 }
 const handle=e=>{
  if(mode==='settings')settings.key(e)
  else if(mode&&e.code==='Escape')close()
  else if(!mode&&e.code==='Enter'&&!e.repeat&&!e.target.closest('button'))el('#embark').click()
 }
 window.addEventListener('keydown',handle)
 el('#embark').onclick=async()=>{
  if(starting)return
  if(prefs.fullscreen&&!document.fullscreenElement&&!navigator.webdriver)document.documentElement.requestFullscreen?.().catch(()=>{})
  starting=true
  home.classList.add('departing')
  const start=el('#embark')
  start.disabled=true
  start.querySelector('span').textContent=returning?'Returning…':'Entering…'
  start.setAttribute('aria-busy','true')
  const step=document.createElement('div')
  step.className='entry-progress'
  step.setAttribute('role','status')
  step.textContent='Preparing '+zone.name
  el('.launchers').append(step)
  const progress=new PerformanceObserver(items=>{
   for(const m of items.getEntries()){
    if(m.name==='build-'+zone.id)step.textContent='Loading '+zone.name
    if(m.name==='assets-'+zone.id)step.textContent='Preparing the mine'
    if(m.name==='prepared-'+zone.id)step.textContent='Lighting the tunnels'
   }
  })
  progress.observe({entryTypes:['mark']})
  el('#primer').disabled=el('#tune').disabled=true
  try{
   await import('./scene.js')
   detach()
   window.removeEventListener('keydown',handle)
   home.remove()
  }catch(err){
   console.error(err)
   home.classList.remove('departing')
   note.textContent='Could not load the mine. Check your connection and enable hardware acceleration.'
   start.disabled=false;start.querySelector('span').textContent='Reload';start.onclick=()=>location.reload()
  }finally{
   progress.disconnect()
   step.remove()
   start.removeAttribute('aria-busy')
  }
 }
}
