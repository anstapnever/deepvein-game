import sharp from 'sharp'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const out='public/generated/'
const bin='node_modules/basisu/bin/win/x64_sse/basisu.exe'
const dir=out+'basis/'
fs.mkdirSync(dir,{recursive:true})
for(const f of ['basis_transcoder.js','basis_transcoder.wasm'])fs.copyFileSync('node_modules/three/examples/jsm/libs/basis/'+f,dir+f)
for(const name of ['bed','stone','wall']){
 for(const kind of ['normal','color','rough']){
  const n=name+'-'+kind
  const file=out+n+'.ktx2'
  if(fs.existsSync(file)&&!process.argv.includes('--force')) continue
  const src='temp/'+n+'.png'
  await sharp(out+n+'.webp').removeAlpha().png().toFile(src)
  execFileSync(bin,['-ktx2','-mipmap','-max_threads','5',...(kind==='normal'?['-uastc','-uastc_level','1','-uastc_rdo_l','1.8']:['-q','210','-comp_level','1']),...(kind==='color'?[]:['-linear']),'-file',src,'-output_file',file],{stdio:'inherit'})
 }
}
for(const n of ['wall','bed']){
 const src='temp/'+n+'-preview.png'
 await sharp(out+n+'-normal.webp').resize(512).removeAlpha().png().toFile(src)
 execFileSync(bin,['-ktx2','-mipmap','-max_threads','4','-uastc','-uastc_level','1','-linear','-file',src,'-output_file',out+n+'-preview.ktx2'],{stdio:'inherit'})
}
