$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
foreach($step in @('record','encode')){
 if((node -p "require('os').freemem()/require('os').totalmem()>.1") -ne 'true'){throw 'RAM usage over 90 percent'}
 [Diagnostics.Process]::GetCurrentProcess().PriorityClass='Normal'
 $env:TEMP=Join-Path $PWD temp
 $env:TMP=$env:TEMP
 if($step -eq 'record'){
  New-Item -ItemType Directory -Force -Path deliverables/guardians | Out-Null
  node tools/route.mjs --hud --guardian lava
 }else{
  ffmpeg -loglevel error -y -framerate 60 -i temp/ui-frames/%d.jpg -f f32le -ar 48000 -ac 2 -i temp/mix.f32 -frames:v 750 -c:v libx264 -threads 6 -pix_fmt yuv420p -preset veryfast -crf 16 -c:a aac -b:a 192k -movflags +faststart deliverables/guardians/Heartkeeper.mp4
 }
 if($LASTEXITCODE){throw $step}
}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames -of compact deliverables/guardians/Heartkeeper.mp4
ffmpeg -loglevel error -y -i deliverables/guardians/Heartkeeper.mp4 -vn -ac 1 -ar 16000 temp/play-guardian.wav
ffmpeg -loglevel error -y -i deliverables/guardians/Heartkeeper.mp4 -vf 'fps=2,scale=352:198,tile=5x5' -frames:v 1 temp/video-guardian.jpg
