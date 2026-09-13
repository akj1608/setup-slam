import crypto from 'crypto'
import { readDb, updateDb } from './db.js'

export const SESSION_COOKIE = 'ss_session'
const TOKEN_DAYS = 30
const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/
const RESERVED = new Set(['admin', 'api', 'auth', 'login', 'logout', 'setup', 'slam', 'support', 'system', 'null', 'undefined'])

export function publicOrigin() {
  const koyeb = process.env.KOYEB_PUBLIC_DOMAIN
    ? `https://${process.env.KOYEB_PUBLIC_DOMAIN.replace(/^https?:\/\//, '')}`
    : ''
  const raw =
    process.env.PUBLIC_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    koyeb ||
    'http://localhost:5173'
  return raw.replace(/\/$/, '')
}

export function parseCookies(req) {
  const header = req.headers.cookie || ''
  const out = {}
  for (const part of header.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq)
    out[key] = decodeURIComponent(trimmed.slice(eq + 1))
  }
  return out
}

export function tokenFromRequest(req) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) return header.slice(7)
  return parseCookies(req)[SESSION_COOKIE] || ''
}

export function sessionCookieHeader(token, { clear = false } = {}) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  if (clear) {
    return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  }
  const maxAge = TOKEN_DAYS * 24 * 60 * 60
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export function publicUser(user) {
  if (!user) return null
  return {
    id: user.id,
    username: user.username || null,
    needsUsername: !user.username,
    suggestedUsername: user.suggestedUsername || '',
    avatarUrl: user.avatarUrl || '',
    providers: Object.keys(user.providers || {}),
  }
}

export function createSessionRecord(userId) {
  return {
    token: crypto.randomBytes(24).toString('hex'),
    userId,
    expiresAt: Date.now() + TOKEN_DAYS * 24 * 60 * 60 * 1000,
  }
}

export async function createSession(userId) {
  return updateDb((db) => {
    db.sessions = (db.sessions || []).filter((s) => s.userId !== userId || s.expiresAt > Date.now())
    const session = createSessionRecord(userId)
    db.sessions.push(session)
    return session
  })
}

export async function userFromToken(token) {
  if (!token) return null
  const db = await readDb()
  const session = (db.sessions || []).find((s) => s.token === token && s.expiresAt > Date.now())
  if (!session) return null
  const user = (db.users || []).find((u) => u.id === session.userId)
  return publicUser(user)
}

export async function logoutToken(token) {
  if (!token) return
  await updateDb((db) => {
    db.sessions = (db.sessions || []).filter((s) => s.token !== token)
  })
}

export async function findOrCreateOAuthUser(profile) {
  const { provider, providerId, email, displayName, avatarUrl, handle } = profile
  if (!provider || !providerId) {
    throw Object.assign(new Error('That sign-in didn’t return an account id.'), { status: 400 })
  }

  return updateDb((db) => {
    db.users = db.users || []
    let user = db.users.find((u) => u.providers?.[provider]?.id === String(providerId))
    if (!user && email) {
      user = db.users.find((u) => u.email && u.email.toLowerCase() === email.toLowerCase())
    }

    const suggested = uniqueSuggestion(db, handle || displayName || email?.split('@')[0] || 'desk')

    if (!user) {
      user = {
        id: crypto.randomUUID(),
        username: null,
        suggestedUsername: suggested,
        email: email || '',
        avatarUrl: avatarUrl || '',
        providers: {},
        createdAt: Date.now(),
      }
      db.users.push(user)
    }

    user.providers = user.providers || {}
    user.providers[provider] = { id: String(providerId), handle: handle || '' }
    if (email && !user.email) user.email = email
    if (avatarUrl && !user.avatarUrl) user.avatarUrl = avatarUrl
    if (!user.suggestedUsername) user.suggestedUsername = suggested
    user.lastLoginAt = Date.now()
    return user
  })
}

function uniqueSuggestion(db, raw) {
  let base = String(raw || 'desk')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 16)
  if (!/^[a-z]/.test(base)) base = `d_${base}`.slice(0, 16)
  if (base.length < 3) base = `desk_${crypto.randomBytes(2).toString('hex')}`

  const taken = new Set(
    (db.users || [])
      .map((u) => (u.username || '').toLowerCase())
      .filter(Boolean)
  )
  if (!taken.has(base) && !RESERVED.has(base)) return base
  for (let i = 2; i < 99; i++) {
    const next = `${base.slice(0, 16)}_${i}`.slice(0, 20)
    if (!taken.has(next) && !RESERVED.has(next)) return next
  }
  return `desk_${crypto.randomBytes(3).toString('hex')}`
}

export function validateUsername(name) {
  const value = String(name || '').trim()
  if (!USERNAME_RE.test(value)) {
    return 'Use 3–20 characters: start with a letter, then letters, numbers, or underscores.'
  }
  if (RESERVED.has(value.toLowerCase())) {
    return 'That name is reserved.'
  }
  return null
}

export async function usernameTaken(name) {
  const db = await readDb()
  const lower = String(name || '').trim().toLowerCase()
  return (db.users || []).some((u) => (u.username || '').toLowerCase() === lower)
}

export async function claimUsername(userId, name) {
  const error = validateUsername(name)
  if (error) throw Object.assign(new Error(error), { status: 400 })
  const value = String(name).trim()

  return updateDb((db) => {
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw Object.assign(new Error('Session expired. Sign in again.'), { status: 401 })
    if (user.username && user.username.toLowerCase() !== value.toLowerCase()) {
      throw Object.assign(new Error('Username is already set.'), { status: 409 })
    }
    const clash = db.users.find(
      (u) => u.id !== userId && (u.username || '').toLowerCase() === value.toLowerCase()
    )
    if (clash) throw Object.assign(new Error('That username is taken.'), { status: 409 })
    user.username = value
    return publicUser(user)
  })
}

export async function authMiddleware(req, res, next) {
  const token = tokenFromRequest(req)
  const user = await userFromToken(token)
  if (!user) {
    return res.status(401).json({ error: 'Log in to do that.' })
  }
  req.user = user
  req.token = token
  next()
}

export async function requireUsername(req, res, next) {
  if (req.user?.needsUsername) {
    return res.status(403).json({ error: 'Pick a username first.', needsUsername: true })
  }
  next()
}

export async function optionalAuth(req, _res, next) {
  const token = tokenFromRequest(req)
  req.user = await userFromToken(token)
  next()
}
