$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
New-Item -ItemType Directory -Force -Path temp,public/generated,assets/raw | Out-Null
$env:TEMP = (Resolve-Path temp).Path
$env:TMP = $env:TEMP
[Diagnostics.Process]::GetCurrentProcess().PriorityClass='Normal'
function Invoke-AssetTool {
  if ((node -p "require('os').freemem()/require('os').totalmem()>.1") -ne 'true') { throw 'RAM usage at least 90 percent' }
  $exe=$args[0]
  $parameters=$args[1..($args.Length-1)]
  & $exe @parameters
  if ($LASTEXITCODE -ne 0) { throw "Asset command failed ($LASTEXITCODE)" }
}
if (!$env:BLENDER_BIN) { throw 'Set BLENDER_BIN to the Blender executable.' }
if (!(Test-Path assets/raw/rock_face_03_Diffuse.jpg)) { Invoke-AssetTool python tools/surfaces.py }
Invoke-AssetTool $env:BLENDER_BIN -b --factory-startup --python-exit-code 1 --python tools/vault.py
Invoke-AssetTool python tools/maps.py
Invoke-AssetTool $env:BLENDER_BIN -b --factory-startup --python-exit-code 1 --python tools/quarry.py
Invoke-AssetTool python tools/quarrymaps.py
Invoke-AssetTool $env:BLENDER_BIN -b --factory-startup --python-exit-code 1 --python tools/flooded.py
Invoke-AssetTool python tools/floodmaps.py
Invoke-AssetTool node tools/basis.mjs --force
Invoke-AssetTool node tools/reduce.mjs Diver
foreach ($name in @('Diver','Pick')) {
  Invoke-AssetTool $env:BLENDER_BIN -b --factory-startup --python-exit-code 1 --python tools/prepare.py -- $name
}
Invoke-AssetTool $env:BLENDER_BIN -b --factory-startup --python-exit-code 1 --python tools/rig.py -- Diver
Invoke-AssetTool node tools/pack.mjs character pick vault nordic quarry flooded
Invoke-AssetTool python tools/audio.py
Invoke-AssetTool python tools/field.py
Invoke-AssetTool python tools/shaft_audio.py
Invoke-AssetTool python tools/score.py
Invoke-AssetTool python tools/mechanism.py
Invoke-AssetTool python tools/reactions.py
Invoke-AssetTool python tools/coins.py
foreach ($level in @('glacial','basalt')){
  Invoke-AssetTool $env:BLENDER_BIN -b --factory-startup --python-exit-code 1 --python tools/flooded.py -- "--$level"
  Invoke-AssetTool python tools/floodmaps.py $level
  Invoke-AssetTool node tools/pack.mjs $level
}
Invoke-AssetTool node tools/probe.mjs ice
Invoke-AssetTool node tools/probe.mjs lava
Invoke-AssetTool node tools/probe.mjs
Invoke-AssetTool node tools/probe.mjs --quarry
Invoke-AssetTool node tools/probe.mjs --mine
Invoke-AssetTool npm.cmd run build
