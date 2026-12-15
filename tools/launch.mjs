import { spawn } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const url = 'http://127.0.0.1:5173/'
const root = fileURLToPath(new URL('../', import.meta.url))
async function ready() {
  let response
  try {
    response = await fetch(url, {signal: AbortSignal.timeout(1500), redirect:'manual'})
  } catch {
    return false
  }
  if (!response.ok || !(await response.text()).includes('<title>Deepvein</title>')) {
    throw Error('Port 5173 is busy. Another app is using this address.')
  }
  return true
}

if (!await ready()) {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'], {
    cwd:root, windowsHide:true, stdio:'ignore', detached:true
  })
  server.unref()
  const limit = Date.now() + 30000
  while (!await ready()) {
    if (server.exitCode !== null || Date.now() > limit) {
      throw Error('Could not start Deepvein. Run npm.cmd run dev in the game folder to see details.')
    }
    await wait(300)
  }
}
console.log('Deepvein is ready at ' + url)
