import './settings.css'
import {prefs,levels,defaults,bindings,bind,keyName,preset,commit} from './preferences.js'

const tabs=['Graphics','Display','Audio','Controls']
const fields=[
 [['preset','Quality preset',levels],['fullscreen','Fullscreen'],['scale','Render scale',50,150],['limit','Frame limit',['Unlimited','30','60','120']],
  ...['shadows','lighting','reflections','textures','effects','distance','post'].map((k,i)=>[k,['Shadows','Lighting','Reflections','Textures','Effects','View distance','Post-processing'][i],levels]),
  ['blur','Motion blur']],
 [['brightness','Brightness',50,150],['fov','Field of view',65,110],['boost','Widen view while sprinting']],
 [['master','Master volume',0,100],['music','Music',0,100],['effectsVol','Sound effects',0,100],['ambient','Ambience',0,100],['ui','Interface',0,100],['quiet','Lower volume in background']],
 [['sensX','Horizontal sensitivity',10,250],['sensY','Vertical sensitivity',10,250],['invert','Invert vertical look'],['smooth','Smooth camera'],['pad','Gamepad sensitivity',10,250]]
]
const format=(k,v)=>v+(k==='fov'?'°':'%')
const button=(id,label,cls='')=>'<button type="button" class="'+cls+'" data-pref="'+id+'">'+label+'</button>'
export function settingsPanel(panel,leave){
 let draft,tab=0,pending='',note=''
 const option=([k,label,lo,hi])=>{
  const v=draft[k],attrs=' aria-label="'+label+'" data-value="'+k+'"'
  let el='<input type="checkbox" '+attrs+(v?' checked':'')+'>'
  if(Array.isArray(lo)){
   el='<select '+attrs+'>'+lo.map((title,i)=>{
    const value=k==='limit'?(Number(title)||0):i
    return '<option value="'+value+'"'+(v===value?' selected':'')+'>'+title+'</option>'
   }).join('')+'</select>'
  }else if(hi)el='<input type="range" '+attrs+' min="'+lo+'" max="'+hi+'" value="'+v+'"><output>'+format(k,v)+'</output>'
  return '<label>'+label+'<span>'+el+'</span></label>'
 }
 function show(keep=false){
  const scroll=keep?panel.querySelector('.options')?.scrollTop:0
  let html='<div class="overline">Deepvein</div><h1 id="menuTitle">Settings</h1><nav>'+tabs.map((t,i)=>button('tab'+i,t,i===tab?'sel':'')).join('')+'</nav><div class="options">'
  if(tab===1)html+='<div class="calibrate" role="img" aria-label="Dark to light calibration ramp"><b>◇</b><b>◇</b><b>◇</b><b>◇</b><b>◇</b></div><p>Adjust until the left diamond is just visible.</p>'
  html+=fields[tab].map(option).join('')
  if(tab===3)html+='<div class="overline">Key bindings</div>'+Object.entries(bindings).map(([k,v])=>button('key'+k,v+'<kbd>'+(pending===k?'Press a key…':keyName(draft.keys[k]||k))+'</kbd>','binding')).join('')
  html+='</div><div class="notice" aria-live="polite">'+note+'</div><footer>'+button('back','Back')+button('reset','Reset to defaults')+button('apply','Apply','apply')+'</footer>'
  panel.innerHTML=html
  panel.querySelector('.options').scrollTop=scroll||0
  calibration()
 }
 function calibration(){const sample=panel.querySelector('.calibrate');if(sample)sample.style.filter='brightness('+draft.brightness+'%)'}
 function open(){tab=0;pending=note='';draft=structuredClone(prefs);draft.fullscreen=!!document.fullscreenElement;show()}
 panel.addEventListener('input',e=>{
  const o=e.target,k=o.dataset.value
  if(!k)return
  draft[k]=o.type==='checkbox'?o.checked:Number(o.value)
  if(k==='preset'){Object.assign(draft,preset(draft.preset));show();return}
  if(o.type==='range'){o.nextElementSibling.textContent=format(k,draft[k]);calibration()}
 })
 async function click(id){
  pending='';note=''
  if(id==='back'){leave();return}
  if(id==='apply'){
   if(draft.fullscreen!==!!document.fullscreenElement){
    try{
     if(draft.fullscreen)await document.documentElement.requestFullscreen()
     else await document.exitFullscreen()
    }catch{draft.fullscreen=false;note='Fullscreen unavailable in this browser.'}
   }
   if(!commit(draft)){note='Could not save settings.'}
   if(!note){leave();return}
  }
  if(id==='reset')draft=defaults()
  if(id.startsWith('tab'))tab=Number(id.at(-1))
  if(id.startsWith('key'))pending=id.slice(3)
  show(!!pending)
 }
 function key(e){
  if(pending){
   e.preventDefault()
   if(e.code!=='Escape'&&!bind(draft.keys,pending,e.code)){note='Choose a letter, number, arrow, Space, Shift, Ctrl, Tab or F1.';show(true);return true}
   note=pending='';show(true);return true
  }
  if(e.code==='Escape'){e.preventDefault();leave()}
  return true
 }
 return {open,key,click}
}
