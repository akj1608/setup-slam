import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.SMOKE_PORT || 3099)
const origin = `http://127.0.0.1:${PORT}`

async function waitForHealth(child, timeoutMs = 20000) {
  const start = Date.now()
  let lastErr = ''
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode != null) throw new Error(`Server exited ${child.exitCode}: ${lastErr}`)
    try {
      const res = await fetch(`${origin}/api/health`)
      if (res.ok) return res.json()
      lastErr = `HTTP ${res.status}`
    } catch (err) {
      lastErr = err.message
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Server did not become healthy: ${lastErr}`)
}

async function json(pathname, { method = 'GET', body, expect } = {}) {
  const res = await fetch(`${origin}${pathname}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (expect && res.status !== expect) {
    throw new Error(`${method} ${pathname} expected ${expect}, got ${res.status} ${JSON.stringify(data)}`)
  }
  return { status: res.status, data }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

const dataDir = await mkdtemp(path.join(os.tmpdir(), 'setup-slam-smoke-'))
const child = spawn(process.execPath, ['server/index.js'], {
  cwd: root,
  env: {
    ...process.env,
    PORT: String(PORT),
    NODE_ENV: 'test',
    PUBLIC_URL: origin,
    DATA_DIR: dataDir,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
})

let logs = ''
child.stdout.on('data', (c) => {
  logs += c
})
child.stderr.on('data', (c) => {
  logs += c
})

const kill = () => {
  if (child.exitCode == null) child.kill('SIGTERM')
}

try {
  const health = await waitForHealth(child)
  assert(health.ok === true, 'health.ok')
  assert(health.origin === origin, `health.origin ${health.origin}`)

  const providers = await json('/api/auth/providers', { expect: 200 })
  assert(providers.data.providers && typeof providers.data.providers === 'object', 'providers')

  const chat = await json('/api/chat/status', { expect: 200 })
  assert(typeof chat.data.configured === 'boolean', 'chat status')

  const taken = await json('/api/auth/username-available?username=ab', { expect: 200 })
  assert(taken.data.available === false, 'short username rejected')

  const free = await json('/api/auth/username-available?username=SmokeUser', { expect: 200 })
  assert(free.data.available === true, 'valid username available')

  const me = await json('/api/auth/me')
  assert(me.status === 401, 'me requires session')

  const board = await json('/api/leaderboard?sort=votes', { expect: 200 })
  assert(Array.isArray(board.data.setups), 'leaderboard setups')
  assert(board.data.setups.length >= 1, 'leaderboard seeded')

  const roast = await json('/api/roast', {
    method: 'POST',
    body: {},
    expect: 400,
  })
  assert(roast.data.error, 'roast needs analysis')

  const analyze = await json('/api/analyze', {
    method: 'POST',
    body: {},
    expect: 400,
  })
  assert(analyze.data.error, 'analyze needs image')

  const unknown = await json('/api/auth/linkedin', { expect: 404 })
  assert(unknown.data.error, 'unknown provider')

  console.log('API smoke passed')
} catch (err) {
  console.error(err.message)
  if (logs.trim()) console.error(logs.slice(-2000))
  process.exitCode = 1
} finally {
  kill()
  await new Promise((r) => setTimeout(r, 300))
  await rm(dataDir, { recursive: true, force: true })
}
