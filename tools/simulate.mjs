import {redeemGeodes,createProfile,harvest,sell,goal,buy,travel,bosses,win,next,minerals,inspect,packs,loadCount} from '../src/progression.js'
// Approximate movement, menu use and boss attempts. Mining, inventory, lift gates
// and prices use game logic. Cash in geodes after selling. No contract rewards or retries.
function sample(seed){
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 let t=0
 const s=createProfile(),timeline=[],cycles=[]
 const mark=title=>timeline.push({at:Math.round(t),title})
 function target(){
  const g=goal(s)
  if(!g||g.kind==='lift'){
   if(s.glove<=s.zone)return {kind:'glove',...next(s,'glove')}
   if(s.armor<=s.zone)return {kind:'armor',...next(s,'armor')}
   if(!(s.wins&(1<<s.zone)))return {kind:'fight',name:bosses[s.zone].name}
  }
  return g
 }
 for(let sale=0;sale<90&&target();sale++){
  const start=t
  let i=0
  while(loadCount(s)<packs[s.pack].capacity){
   const options=minerals.filter(m=>!inspect(s,m.id).error)
   if(!options.length||++i>90)throw Error('no target')
   const pool=options.flatMap(o=>Array([7,4,2,1][o.rarity]).fill(o))
   const m=pool[Math.floor(rand()*pool.length)]
   const hits=inspect(s,m.id).hits
   t+=2.4+rand()*2.4+.61*.59
   for(let h=0;h<hits-1;h++)t+=.025+.424/(1+Math.min(.3,h*.085))
   const drop=harvest(s,m.id,rand)
   if(drop.first)mark(m.name)
   if(drop.geode){t+=1.7;mark('Geode')}
  }
  t+=9+rand()*6
  sell(s);redeemGeodes(s)
  cycles.push(Math.round(t-start))
  while(target()){
   const g=target()
   if(g.kind==='fight'){
    const benchmark=[14.22,14.11,18.96,15.81,15.33][s.zone]
    t+=benchmark*(1+rand()*.6)+5
    win(s);mark(g.name);continue
   }
   if(!buy(s,g.kind))break
   if(g.kind==='lift'){t+=4.5;travel(s,s.deepest)}
   mark(g.name)
  }
 }
 if(s.wins!==31)throw Error('Incomplete route')
 const gaps=timeline.map((e,i)=>e.at-(timeline[i-1]?.at||0))
 const upgrades=timeline.filter(e=>!minerals.some(m=>m.name===e.title)&&e.title!=='Geode')
 return {duration:t,maxGap:Math.max(...gaps),cycles,upgrades}
}
const samples=Array.from({length:500},(_,i)=>sample(447+i*37))
const quantile=(v,p)=>Math.round(v.sort((a,b)=>a-b)[Math.floor(v.length*p)])
const times=xs=>[.1,.5,.9].map(p=>quantile(xs,p))
console.log('Simulated 500 players, P10 / P50 / P90, seconds')
for(let i=0;i<samples[0].upgrades.length;i++){
 const picks=samples.map(s=>s.upgrades[i]).filter(Boolean)
 console.log(picks[0]?.title,picks.length,times(picks.map(e=>e.at)))
}
console.log('Sale intervals',times(samples.flatMap(s=>s.cycles)))
console.log('Longest gaps',times(samples.map(s=>s.maxGap)))
console.log('Gaps over 120s',samples.filter(s=>s.maxGap>120).length)
