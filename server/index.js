import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { buildSystemPrompt } from './context.js'
import { chatWithAI, getAIStatus } from './ai.js'
import { generateRoast } from './roast.js'
import { analyzeSetupWithAI } from './analyze.js'
import { createPreviewWithScores } from './preview.js'
import {
  logoutToken,
  authMiddleware,
  optionalAuth,
  requireUsername,
  userFromToken,
  tokenFromRequest,
  sessionCookieHeader,
  claimUsername,
  usernameTaken,
  validateUsername,
  publicOrigin,
} from './auth.js'
import { enabledProviders, startOAuth, finishOAuth, oauthRedirect } from './oauth.js'
import { seedLeaderboard, listSetups, submitSetup, toggleVote, readThumb } from './leaderboard.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const OAUTH_PROVIDERS = new Set(['google', 'github', 'x'])
const distDir = path.join(__dirname, '..', 'dist')

app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()')
  next()
})
app.use(
  cors({
    origin: publicOrigin(),
    credentials: true,
  })
)
app.use(express.json({ limit: '16mb' }))

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

app.get('/api/chat/status', (_req, res) => {
  res.json(getAIStatus())
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, origin: publicOrigin() })
})

app.get('/api/auth/providers', (_req, res) => {
  res.json({ providers: enabledProviders() })
})

app.get('/api/auth/username-available', wrap(async (req, res) => {
  const username = String(req.query.username || '')
  const formatError = validateUsername(username)
  if (formatError) return res.json({ available: false, reason: formatError })
  const taken = await usernameTaken(username)
  res.json({ available: !taken, reason: taken ? 'That username is taken.' : '' })
}))

app.post('/api/auth/username', wrap(authMiddleware), wrap(async (req, res) => {
  const user = await claimUsername(req.user.id, req.body.username)
  res.json({ user })
}))

app.post('/api/auth/logout', wrap(async (req, res) => {
  await logoutToken(tokenFromRequest(req))
  res.setHeader('Set-Cookie', sessionCookieHeader('', { clear: true }))
  res.json({ ok: true })
}))

app.get('/api/auth/me', wrap(async (req, res) => {
  const user = await userFromToken(tokenFromRequest(req))
  if (!user) return res.status(401).json({ error: 'Not logged in.' })
  res.json({ user })
}))

app.get('/api/auth/:provider', wrap(async (req, res) => {
  const { provider } = req.params
  if (!OAUTH_PROVIDERS.has(provider)) {
    return res.status(404).json({ error: 'Unknown sign-in provider.' })
  }
  const url = await startOAuth(provider)
  res.redirect(url)
}))

app.get('/api/auth/:provider/callback', wrap(async (req, res) => {
  const { provider } = req.params
  if (!OAUTH_PROVIDERS.has(provider)) {
    return res.status(404).json({ error: 'Unknown sign-in provider.' })
  }
  try {
    const result = await finishOAuth(provider, {
      code: req.query.code,
      state: req.query.state,
      error: req.query.error,
    })
    oauthRedirect(res, result)
  } catch (err) {
    oauthRedirect(res, { error: err.message || 'Sign-in didn’t complete.' })
  }
}))

app.get('/api/leaderboard', wrap(optionalAuth), wrap(async (req, res) => {
  const sort = ['votes', 'score', 'new'].includes(req.query.sort) ? req.query.sort : 'votes'
  const setups = await listSetups(sort, req.user?.id)
  res.json({ setups })
}))

app.get('/api/leaderboard/thumb/:id', wrap(async (req, res) => {
  const buf = await readThumb(req.params.id)
  if (!buf) return res.status(404).end()
  res.set('Content-Type', 'image/jpeg')
  res.set('Cache-Control', 'public, max-age=86400')
  res.send(buf)
}))

app.post('/api/leaderboard', wrap(authMiddleware), wrap(requireUsername), wrap(async (req, res) => {
  const setup = await submitSetup(req.user, req.body)
  res.json({ setup })
}))

app.post('/api/leaderboard/:id/vote', wrap(authMiddleware), wrap(requireUsername), wrap(async (req, res) => {
  const setup = await toggleVote(req.user, req.params.id)
  res.json({ setup })
}))

app.post('/api/preview', async (req, res) => {
  try {
    const { image, mimeType, dimensions, products = [], stylePreset, compositeFallback } = req.body

    if (!image) {
      return res.status(400).json({ error: 'Image is required' })
    }

    const status = getAIStatus()
    if (!status.configured) {
      return res.status(503).json({ error: 'AI not configured', fallback: true })
    }

    const result = await createPreviewWithScores({
      image,
      mimeType,
      dimensions,
      products,
      stylePreset,
      compositeFallback,
    })

    res.json(result)
  } catch (err) {
    console.error('Preview error:', err.message)
    res.status(500).json({ error: err.message, fallback: true })
  }
})

app.post('/api/analyze', async (req, res) => {
  try {
    const { image, mimeType, dimensions } = req.body

    if (!image) {
      return res.status(400).json({ error: 'Image is required' })
    }

    const status = getAIStatus()
    if (!status.configured) {
      return res.status(503).json({ error: 'AI not configured', fallback: true })
    }

    const analysis = await analyzeSetupWithAI(image, mimeType, dimensions)
    res.json({ analysis, provider: analysis.aiProvider, model: analysis.aiModel })
  } catch (err) {
    console.error('Analyze error:', err.message)
    res.status(500).json({ error: err.message, fallback: true })
  }
})

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [], context = {} } = req.body

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' })
    }

    const status = getAIStatus()
    if (!status.configured) {
      return res.status(503).json({
        error: 'AI not configured',
        fallback: true,
        message: 'Add GROQ_API_KEY or GEMINI_API_KEY to your .env file',
      })
    }

    const systemPrompt = buildSystemPrompt(context)
    const messages = [
      ...history
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: message.trim() },
    ]

    const reply = await chatWithAI(systemPrompt, messages)

    res.json({
      reply,
      provider: status.provider,
      model: status.model,
    })
  } catch (err) {
    console.error('Chat error:', err.message)
    res.status(500).json({
      error: err.message,
      fallback: true,
    })
  }
})

app.post('/api/roast', async (req, res) => {
  try {
    const { context = {} } = req.body

    if (!context.analysis) {
      return res.status(400).json({ error: 'Analysis context required' })
    }

    const status = getAIStatus()
    if (!status.configured) {
      return res.status(503).json({ error: 'AI not configured', fallback: true })
    }

    const roast = await generateRoast(context)
    res.json({ roast, provider: status.provider })
  } catch (err) {
    console.error('Roast error:', err.message)
    res.status(500).json({ error: err.message, fallback: true })
  }
})

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  const status = err.status || 500
  if (req.path.startsWith('/api')) {
    res.status(status).json({ error: err.message || 'Server error' })
    return
  }
  next(err)
})

if (existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0 }))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(distDir, 'index.html'), (err) => {
      if (err) next(err)
    })
  })
}

seedLeaderboard().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    const status = getAIStatus()
    console.log(`Setup Slam on http://0.0.0.0:${PORT} (${publicOrigin()})`)
    console.log(`AI provider: ${status.configured ? `${status.provider} (${status.model})` : 'NOT CONFIGURED — using fallback'}`)
  })
})
