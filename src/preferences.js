// Device preferences stay separate from the save file and preview profiles.
export const settingsKey='deepvein.settings.v1'
export const levels=['Low','Medium','High','Ultra']
export const bindings={
 KeyW:'Forward',KeyS:'Back',KeyA:'Left',KeyD:'Right',ShiftLeft:'Sprint',Space:'Jump',
 Digit1:'Mining tool',Digit2:'Gauntlet',KeyB:'Guardian',KeyE:'Interact',KeyQ:'Scan',
 Tab:'Field pack',KeyM:'Music',KeyH:'Guide',F1:'Hide HUD'
}
const graphics=['shadows','lighting','reflections','textures','effects','distance','post']
export function preset(i){
 return {preset:i,scale:[65,85,100,120][i],...Object.fromEntries(graphics.map(key=>[key,i]))}
}
let auto=2
export function defaults(){
 return {...preset(auto),limit:0,blur:true,fullscreen:false,brightness:100,fov:90,boost:true,
  master:100,music:100,effectsVol:100,ambient:100,ui:100,quiet:true,
  sensX:100,sensY:100,invert:false,smooth:false,pad:100,keys:{}}
}
export const prefs=defaults()
const callbacks=[]
export function watch(fn){callbacks.push(fn);fn(prefs)}
const allowed=/^(Key[A-Z]|Digit[0-9]|Space|Tab|ShiftLeft|ShiftRight|ControlLeft|ControlRight|Arrow(Up|Down|Left|Right)|F1)$/
const ranges={scale:[50,150],brightness:[50,150],fov:[65,110],sensX:[10,250],sensY:[10,250],pad:[10,250]}
export function normalize(input){
 const p=defaults()
 if(!input||typeof input!=='object')return p
 for(const [name,val] of Object.entries(p)){
  const value=input[name]
  if(typeof value!==typeof val)continue
  if(typeof val==='boolean')p[name]=value
  if(!Number.isFinite(value))continue
  if(name==='limit'){if([0,30,60,120].includes(value))p.limit=value;continue}
  const [lo,hi]=ranges[name]??[0,graphics.includes(name)||name==='preset'?3:100]
  p[name]=Math.max(lo,Math.min(hi,Math.round(value)))
 }
 const entries=Object.keys(bindings).map(k=>[k,input.keys?.[k]??k])
 if(entries.every(([,v])=>typeof v==='string'&&allowed.test(v))&&new Set(entries.map(([,v])=>v)).size===entries.length)
  p.keys=Object.fromEntries(entries.filter(([k,v])=>k!==v))
 return p
}
export function initialize(adapter){
 const desc=[adapter?.vendor,adapter?.architecture,adapter?.description].join(' ')
 auto=/swiftshader|software|llvmpipe/i.test(desc)?0:/nvidia|radeon rx|apple|amd/i.test(desc)?2:1
 let saved
 try{saved=JSON.parse(localStorage.getItem(settingsKey))}catch{}
 Object.assign(prefs,normalize(saved))
}
export function command(code){
 for(const [action,key] of Object.entries(prefs.keys))if(code===key)return action
 if(prefs.keys[code])return ''
 if(code==='ShiftRight')return prefs.keys.ShiftLeft?'':'ShiftLeft'
 return code
}
export const keyName=c=>c.replace(/^(Key|Digit)/,'').replace(/^ShiftLeft$/,'Shift').replace(/^ControlLeft$/,'Ctrl')
export function shown(code){return keyName(prefs.keys[code]||code)}
export function instructions(text){
 return text.replace(/Press ([EBQ])\b|WASD|\bSpace\b/g,(str,k)=>k?'Press '+shown('Key'+k):str==='Space'?shown('Space'):[...'WASD'].map(c=>shown('Key'+c)).join(''))
}
export function bind(keys,action,code){
 if(!allowed.test(code))return false
 const duplicate=Object.keys(bindings).find(k=>(keys[k]||k)===code)
 if(duplicate)keys[duplicate]=keys[action]||action
 keys[action]=code
 return true
}
export function commit(draft){
 const next=normalize(draft)
 try{localStorage.setItem(settingsKey,JSON.stringify(next))}catch{return false}
 Object.assign(prefs,next)
 for(const fn of callbacks)fn(prefs)
 return true
}
