// Original silhouettes for the headframe, ore tram and distant ridges.
const pine='<path d="M0 0 5 15 2 14 7 22 2 21 9 31 1 30 1 35H-1V30L-9 31 -2 21 -7 22 -2 14 -5 15Z"/>'
const forest=Array.from({length:39},(_,i)=>{
 const x=85+8*i,y=124-45*Math.pow(x/385,4)-11*Math.sin(i*.21),size=.23+.37*Math.sin(i*13.1)**2+Math.max(0,i-33)*.13
 return '<g transform="translate('+x+' '+(y-size*30)+') scale('+size+')">'+pine+'</g>'
}).join('')
export const ridge=`<svg viewBox="0 0 380 129" fill="none" class="ridge" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
 <defs>
  <radialGradient id="sun"><stop stop-color="#fec881" stop-opacity=".65"/><stop offset="1" stop-color="#ffae65" stop-opacity="0"/></radialGradient>
  <linearGradient id="disk" x2="0" y2="1"><stop stop-color="#fff2c9"/><stop offset="1" stop-color="#ec9357"/></linearGradient>
 </defs>
 <circle cx="236" cy="77" r="112" fill="url(#sun)"/>
 <circle cx="236" cy="77" r="34" fill="url(#disk)"/>
 <g stroke="#ffd091" stroke-width=".65"><circle cx="236" cy="77" r="39" opacity=".5"/><path d="M87 81h81m-40-6h39m-10-4h24m87-29h63m-47-4h30M128 48h16m-8-8v16M278 23h9m-4-4v8M194 33h7m-4-4v8"/></g>
 <path fill="#936a51" d="M1 129 101 98 128 86 138 86 180 58 190 67 196 66 231 88 249 82 256 83 293 59 335 83 380 73V129Z"/>
 <path fill="#f9bb76" d="M137 87 180 58 164 76 168 68 156 81 159 75ZM251 86 293 59 268 81 270 76Z"/>
 <path fill="#594b43" d="M60 129 127 72 143 85 152 85 181 106 220 86 233 92 275 74 284 78 344 47 380 65V129Z"/>
 <path fill="#343636" d="M69 129 104 95 115 98 129 89 172 108 228 97 250 103 267 89 297 90 308 85 380 69V129Z"/>
 <g stroke="#172026" stroke-linecap="round">
  <path d="M61 35Q186 109 327 32L380 13M60 38Q187 112 327 35L380 16"/>
  <path stroke-width="3" d="M307 100 319 36H332L347 100M313 61H337M309 80H343M310 45H340M303 27H343"/>
  <path stroke-width="1.6" d="M317 45 337 61 310 80 346 96M334 45 313 61 342 80 310 97M311 33h28"/>
  <path fill="#172026" d="M307 27 320 19H333L340 27ZM311 27H339V39H311Z"/>
  <path stroke="#f0b765" stroke-width="5" stroke-dasharray="4 2" d="M315 33H335"/>
  <path d="M218 60v10l-8 6h16l-8-6M272 58v-9l-7 14h14l-7-6" stroke-width="1.6"/>
  <path fill="#172026" d="M208 75H228L225 85H211ZM264 62H280L277 70H267Z"/>
 </g>
 <g fill="#182226">${forest}<path d="M0 129 100 115 186 114 253 122 314 96 380 76V130H0Z"/></g>
</svg>`

// Each mineral is cut from a few planes, tinted by its catalogue colour.
export function gem(tint,style=0){
 const shapes=[
  'M6 14 17 3 29 6 35 22 22 36 9 32Z M6 14 22 18 29 6 M22 18 22 36 M17 3 22 18 M35 22 22 18',
  'M8 31 10 12 18 3 24 12 24 18 33 13 34 22 26 34 16 37Z M8 31 16 37 17 16 10 12 M17 16 24 12 M16 37 24 18 M16 37 28 23 33 13 M28 23 26 34',
  'M4 18 14 7 24 5 36 16 31 29 16 36 6 29Z M4 18 16 23 36 16 M16 23 16 36 M14 7 16 23 24 5 M31 29 16 23'
 ][style%3]
 return '<svg class="gem" aria-hidden="true" viewBox="0 0 40 40" style="color:'+tint+'"><path d="'+shapes.split(' M')[0]+'" fill="currentColor" opacity=".67"/><path d="'+['M6 14 17 3 29 6 22 18Z','M10 12 18 3 24 12 17 16 16 37 8 31Z','M4 18 14 7 24 5 36 16 16 23Z'][style%3]+'" fill="currentColor"/><path d="'+shapes+'" stroke="white" stroke-opacity=".55" stroke-width=".9" fill="none"/></svg>'
}
