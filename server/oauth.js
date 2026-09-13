import crypto from 'crypto'
import { updateDb } from './db.js'
import { createSession, findOrCreateOAuthUser, publicOrigin, sessionCookieHeader } from './auth.js'

const STATE_TTL_MS = 10 * 60 * 1000

export function enabledProviders() {
  return {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    x: Boolean(process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET),
  }
}

function callbackUrl(provider) {
  return `${publicOrigin()}/api/auth/${provider}/callback`
}

function pkcePair() {
  const verifier = crypto.randomBytes(32).toString('base64url')
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
  return { verifier, challenge }
}

async function saveState(record) {
  return updateDb((db) => {
    const now = Date.now()
    db.oauthStates = (db.oauthStates || []).filter((s) => s.expiresAt > now)
    db.oauthStates.push({ ...record, expiresAt: now + STATE_TTL_MS })
    return record.id
  })
}

async function takeState(id) {
  return updateDb((db) => {
    const now = Date.now()
    db.oauthStates = db.oauthStates || []
    const idx = db.oauthStates.findIndex((s) => s.id === id && s.expiresAt > now)
    if (idx === -1) return null
    const [row] = db.oauthStates.splice(idx, 1)
    return row
  })
}

function formBody(obj) {
  return new URLSearchParams(obj).toString()
}

export async function startOAuth(provider) {
  const enabled = enabledProviders()
  if (!enabled[provider]) {
    throw Object.assign(new Error(`${providerLabel(provider)} sign-in isn’t configured.`), { status: 503 })
  }

  const { verifier, challenge } = pkcePair()
  const id = crypto.randomBytes(24).toString('hex')
  await saveState({ id, provider, verifier })

  if (provider === 'google') {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID)
    url.searchParams.set('redirect_uri', callbackUrl('google'))
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('scope', 'openid email profile')
    url.searchParams.set('state', id)
    url.searchParams.set('code_challenge', challenge)
    url.searchParams.set('code_challenge_method', 'S256')
    url.searchParams.set('prompt', 'select_account')
    return url.toString()
  }

  if (provider === 'github') {
    const url = new URL('https://github.com/login/oauth/authorize')
    url.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID)
    url.searchParams.set('redirect_uri', callbackUrl('github'))
    url.searchParams.set('scope', 'read:user user:email')
    url.searchParams.set('state', id)
    return url.toString()
  }

  if (provider === 'x') {
    const url = new URL('https://twitter.com/i/oauth2/authorize')
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('client_id', process.env.X_CLIENT_ID)
    url.searchParams.set('redirect_uri', callbackUrl('x'))
    url.searchParams.set('scope', 'users.read tweet.read')
    url.searchParams.set('state', id)
    url.searchParams.set('code_challenge', challenge)
    url.searchParams.set('code_challenge_method', 'S256')
    return url.toString()
  }

  throw Object.assign(new Error('Unknown sign-in provider.'), { status: 400 })
}

export async function finishOAuth(provider, { code, state, error }) {
  if (error) {
    throw Object.assign(new Error(oauthErrorMessage(error)), { status: 400 })
  }
  if (!code || !state) {
    throw Object.assign(new Error('Sign-in was cancelled or incomplete.'), { status: 400 })
  }

  const saved = await takeState(state)
  if (!saved || saved.provider !== provider) {
    throw Object.assign(new Error('That sign-in expired. Try again.'), { status: 400 })
  }

  const profile = await fetchProfile(provider, code, saved.verifier)
  const user = await findOrCreateOAuthUser(profile)
  const session = await createSession(user.id)
  return { user, token: session.token }
}

export function oauthRedirect(res, { token, user, error }) {
  const app = publicOrigin()
  if (error) {
    res.setHeader('Set-Cookie', sessionCookieHeader('', { clear: true }))
    res.redirect(`${app}/?auth_error=${encodeURIComponent(error)}`)
    return
  }
  res.setHeader('Set-Cookie', sessionCookieHeader(token))
  const next = user.username ? 'ok' : 'username'
  res.redirect(`${app}/?auth=${next}`)
}

function providerLabel(id) {
  if (id === 'x') return 'X'
  if (id === 'github') return 'GitHub'
  if (id === 'google') return 'Google'
  return id
}

function oauthErrorMessage(error) {
  if (error === 'access_denied') return 'Sign-in was cancelled.'
  return 'Sign-in didn’t complete.'
}

async function fetchProfile(provider, code, verifier) {
  if (provider === 'google') return googleProfile(code, verifier)
  if (provider === 'github') return githubProfile(code)
  if (provider === 'x') return xProfile(code, verifier)
  throw new Error('Unknown provider')
}

async function googleProfile(code, verifier) {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl('google'),
      code_verifier: verifier,
    }),
  })
  const token = await tokenRes.json()
  if (!tokenRes.ok || !token.access_token) {
    throw Object.assign(new Error('Google didn’t accept that sign-in.'), { status: 401 })
  }

  const meRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token.access_token}` },
  })
  const me = await meRes.json()
  if (!meRes.ok || !me.sub) {
    throw Object.assign(new Error('Couldn’t read the Google profile.'), { status: 401 })
  }

  return {
    provider: 'google',
    providerId: me.sub,
    email: me.email || '',
    displayName: me.name || me.given_name || '',
    handle: me.given_name || me.email?.split('@')[0] || '',
    avatarUrl: me.picture || '',
  }
}

async function githubProfile(code) {
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: callbackUrl('github'),
    }),
  })
  const token = await tokenRes.json()
  if (!tokenRes.ok || !token.access_token) {
    throw Object.assign(new Error('GitHub didn’t accept that sign-in.'), { status: 401 })
  }

  const headers = {
    Authorization: `Bearer ${token.access_token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'setup-slam',
  }
  const meRes = await fetch('https://api.github.com/user', { headers })
  const me = await meRes.json()
  if (!meRes.ok || !me.id) {
    throw Object.assign(new Error('Couldn’t read the GitHub profile.'), { status: 401 })
  }

  let email = me.email || ''
  if (!email) {
    const emailsRes = await fetch('https://api.github.com/user/emails', { headers })
    const emails = await emailsRes.json().catch(() => [])
    if (Array.isArray(emails)) {
      email = emails.find((e) => e.primary && e.verified)?.email || emails.find((e) => e.verified)?.email || ''
    }
  }

  return {
    provider: 'github',
    providerId: String(me.id),
    email,
    displayName: me.name || me.login || '',
    handle: me.login || '',
    avatarUrl: me.avatar_url || '',
  }
}

async function xProfile(code, verifier) {
  const basic = Buffer.from(`${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`).toString('base64')
  const tokenRes = await fetch('https://api.twitter.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody({
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl('x'),
      code_verifier: verifier,
      client_id: process.env.X_CLIENT_ID,
    }),
  })
  const token = await tokenRes.json()
  if (!tokenRes.ok || !token.access_token) {
    throw Object.assign(new Error('X didn’t accept that sign-in.'), { status: 401 })
  }

  const meRes = await fetch('https://api.twitter.com/2/users/me?user.fields=profile_image_url,username,name', {
    headers: { Authorization: `Bearer ${token.access_token}` },
  })
  const body = await meRes.json()
  const me = body.data
  if (!meRes.ok || !me?.id) {
    throw Object.assign(new Error('Couldn’t read the X profile.'), { status: 401 })
  }

  return {
    provider: 'x',
    providerId: me.id,
    email: '',
    displayName: me.name || '',
    handle: me.username || '',
    avatarUrl: me.profile_image_url || '',
  }
}
