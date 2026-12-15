param([string[]]$Shots=@('crystal','yard','water','ice','guardian'))
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$env:TEMP=Join-Path $PWD temp
$env:TMP=$env:TEMP
[Diagnostics.Process]::GetCurrentProcess().PriorityClass='Normal'
function Confirm-FreeMemory {
 if((node -p "require('os').freemem()/require('os').totalmem()>.1") -ne 'true'){throw 'More than 90% memory in use'}
}
$flags=@{crystal=@('crystal');yard=@('--quarry');water=@('--mine');ice=@('ice');guardian=@('--guardian','lava')}
New-Item -ItemType Directory -Path temp/reel,deliverables/release -Force |Out-Null
foreach($shot in $Shots){
 Confirm-FreeMemory
 $opts=$flags[$shot]
 if(!$opts){throw 'Unknown clip'}
 node tools/route.mjs --record --reel @opts
 if($LASTEXITCODE){throw "Capture failed for $shot"}
 Confirm-FreeMemory
 ffmpeg -loglevel error -y -r 60 -i temp/play.h264 -f f32le -ar 48000 -ac 2 -i temp/mix.f32 -c:v copy -c:a aac -b:a 192k -movflags +faststart "temp/reel/$shot.mp4"
 if($LASTEXITCODE){throw "Encode failed for $shot"}
 ffmpeg -loglevel error -y -i "temp/reel/$shot.mp4" -vf 'fps=1,scale=288:162,tile=4x3' -frames:v 1 "temp/$shot-contact.jpg"
 if($LASTEXITCODE){throw "Review failed for $shot"}
}
