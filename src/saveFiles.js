import {saveKey,restore,zones} from './progression.js'

// Transfer only game data. Never import settings, identifiers or browser state.
function parseSave(raw){
 const p=restore(raw,null)
 if(!p)throw Error('Invalid save')
 return p
}
export function saveFiles(panel,expected,close){
 panel.innerHTML='<header><div class="overline">Deepvein · Local progress</div><h1 id="menuTitle">Save files</h1></header>'+
  '<p>Moving to a different browser or game link? Download your progress here, then import the file on the other page.</p>'+
  '<button id="downloadSave">Download save<span class="end">↓</span></button>'+
  '<button id="uploadSave">Import save<span class="end">↑</span></button>'+
  '<input type="file" accept=".json,application/json" hidden>'+
  '<p role="status" aria-live="polite"></p><button id="applySave" hidden></button>'+
  '<footer><button id="backToMenu">Back <kbd>Esc</kbd></button></footer>'
 const find=s=>panel.querySelector(s)
 const input=find('input'),download=find('#downloadSave'),apply=find('#applySave'),note=find('[role=status]')
 download.disabled=!expected
 find('#backToMenu').onclick=close
 const unchanged=()=>{
  if(localStorage.getItem(saveKey)===expected)return true
  note.textContent='Progress changed in another tab. Reload before continuing.'
  return false
 }
 download.onclick=()=>{
  try{
   if(!unchanged())return
   const p=parseSave(expected)
   const url=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}))
   const link=document.createElement('a')
   link.href=url;link.download='Deepvein-shaft-0'+(1+p.zone)+'-'+Date.now()+'.json'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch{note.textContent='Cannot read this save. Your progress is unchanged.'}
 }
 find('#uploadSave').onclick=()=>{
  apply.hidden=true;note.textContent='';input.value='';input.click()
 }
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  try{
   if(file.size>65536)throw Error('File too large')
   const p=parseSave(await file.text())
   if(input.files[0]!==file)return
   note.textContent='Shaft 0'+(1+p.zone)+' · '+zones[p.zone].name+' · $'+p.coins.toLocaleString('en-US')+
    (expected?' — This will replace your local save. Download it first to keep a copy.':'')
   apply.hidden=false
   apply.textContent=expected?'Replace local save':'Load this save'
   apply.onclick=()=>{
    try{
     if(!unchanged())return
     localStorage.setItem(saveKey,JSON.stringify(p))
     apply.disabled=true
     location.reload()
    }catch{note.textContent='Could not store this file. Your progress is unchanged.'}
   }
  }catch{apply.hidden=true;note.textContent='Choose a valid Deepvein save file. Your progress is unchanged.'}
 }
}
