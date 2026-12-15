import {execFileSync} from 'node:child_process'
import {freemem,totalmem} from 'node:os'
import sharp from 'sharp'
import fs from 'node:fs'
const out='deliverables/release'
fs.mkdirSync(out,{recursive:true})
const run=(...args)=>{
 if(freemem()/totalmem()<.1)throw Error('Low memory')
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})
}
const timeline=[
 ['crystal',.37,1.5],['yard',1.68,3],['water',4.99,2.25],
 ['ice',5.91,2.25],['guardian',2.61,4.5],['crystal',7.3,1.5]
]
const logo=`<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
 <rect width="100%" height="100%" fill="#020e17" fill-opacity=".68"/>
 <g transform="translate(960 388)" stroke="#ffcf7e" fill="none" stroke-width="2.5">
  <path d="M-350 0h286M350 0H64M0-52 37 0 0 52 -37 0Z M-42-23 -60 0 -42 23 M42-23 60 0 42 23"/>
  <path d="M0-29 16 0 0 29 -16 0Z" fill="#ffd393"/>
 </g>
 <g text-anchor="middle">
  <text x="970" y="606" font-family="Georgia,serif" font-size="146" letter-spacing="17" fill="#fff1d4">DEEPVEIN</text>
  <text x="963" y="702" font-family="Segoe UI,sans-serif" font-size="32" font-weight="600" letter-spacing="7" fill="#ffcf83">PLAY IN YOUR BROWSER</text>
 </g></svg>`
await sharp(Buffer.from(logo)).png().toFile('temp/reel/end.png')
let args=[],graph=[],pairs=''
timeline.forEach(([shot,start,d],i)=>{
 args.push('-ss',String(start),'-t',String(d),'-i','temp/reel/'+shot+'.mp4')
 graph.push('['+i+':v]trim=end_frame='+Math.round(d*60)+',setpts=PTS-STARTPTS,fps=60[v'+i+']')
 graph.push('['+i+':a]atrim=duration='+d+',asetpts=PTS-STARTPTS,volume='+(shot==='guardian'?0.61:1)+',afade=t=in:d=0.035,afade=t=out:st='+(d-.065)+':d=0.065[a'+i+']')
 pairs+='[v'+i+'][a'+i+']'
 const at=[1.17,2.95,6.5,8.15,4.54,8.14][i]
 run('-ss',String(at),'-i','temp/reel/'+shot+'.mp4','-frames:v','1',out+'/'+(i+1)+'-'+shot+'.png')
})
args.push('-ss','21','-t','15','-i','public/generated/audio/afterglow.mp3','-loop','1','-framerate','60','-t','1.5','-i','temp/reel/end.png')
graph.push(pairs+'concat=n=6:v=1:a=1[film][game]',
 '[7:v]format=rgba,fade=t=in:st=0:d=0.18:alpha=1,setpts=PTS-STARTPTS+13.5/TB[card]',
 '[film][card]overlay=0:0:enable=\'gte(t,13.5)\',format=yuv420p[v]',
 '[6:a]aresample=48000,volume=0.7,afade=t=in:d=0.08,afade=t=out:st=14.5:d=0.5[score]',
 '[game][score]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.91:level=false:latency=true[a]')
run(...args,'-filter_complex',graph.join(';'),'-map','[v]','-map','[a]','-t','15','-c:v','libx264','-threads','6','-preset','fast','-crf','16','-maxrate','22M','-bufsize','36M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out+'/Deepvein-X.mp4')
run('-i',out+'/Deepvein-X.mp4','-vf','fps=2,scale=320:180,tile=5x6','-frames:v','1','temp/reel-preview.jpg')
run('-i',out+'/Deepvein-X.mp4','-vn','-ar','16000','-ac','1','temp/reel.wav')
execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,r_frame_rate,duration,nb_frames','-of','compact',out+'/Deepvein-X.mp4'],{stdio:'inherit'})
