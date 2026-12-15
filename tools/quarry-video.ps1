$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$load=node -p "require('os').freemem()/require('os').totalmem()>.1"
if($load -ne 'true'){throw 'RAM usage over 90 percent'}
[Diagnostics.Process]::GetCurrentProcess().PriorityClass='Normal'
$env:TEMP=(Join-Path $PWD temp)
$env:TMP=$env:TEMP
New-Item -ItemType Directory -Force -Path deliverables/quarry | Out-Null
node tools/route.mjs --record --quarry
if($LASTEXITCODE -ne 0){throw "record failed"}
$load=node -p "require('os').freemem()/require('os').totalmem()>.1"
if($load -ne 'true'){throw 'RAM usage over 90 percent'}
[Diagnostics.Process]::GetCurrentProcess().PriorityClass='Normal'
$env:TEMP=(Join-Path $PWD temp)
$env:TMP=$env:TEMP
ffmpeg -loglevel error -y -r 60 -i temp/play.h264 -f f32le -ar 48000 -ac 2 -i temp/mix.f32 -c:v copy -c:a aac -b:a 192k -movflags +faststart deliverables/quarry/Deepvein.mp4
if($LASTEXITCODE -ne 0){throw "ffmpeg failed"}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames -of compact deliverables/quarry/Deepvein.mp4
ffmpeg -loglevel error -y -i deliverables/quarry/Deepvein.mp4 -vn -ac 1 -ar 16000 temp/play2.wav
ffmpeg -loglevel error -y -i deliverables/quarry/Deepvein.mp4 -vf 'fps=2,scale=352:198,tile=5x5' -frames:v 1 temp/video2.jpg
