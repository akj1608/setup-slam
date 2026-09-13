const jsonHeaders = { 'Content-Type': 'application/json' }

async function parse(res) {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export async function fetchMe() {
  const res = await fetch('/api/auth/me', { credentials: 'include' })
  if (!res.ok) return null
  const data = await res.json()
  return data.user
}

export async function fetchProviders() {
  try {
    const data = await parse(await fetch('/api/auth/providers', { credentials: 'include' }))
    return data.providers || {}
  } catch {
    return { google: false, github: false, x: false }
  }
}

export async function checkUsername(username) {
  const data = await parse(
    await fetch(`/api/auth/username-available?username=${encodeURIComponent(username)}`, {
      credentials: 'include',
    })
  )
  return data
}

export async function saveUsername(username) {
  const data = await parse(
    await fetch('/api/auth/username', {
      method: 'POST',
      credentials: 'include',
      headers: jsonHeaders,
      body: JSON.stringify({ username }),
    })
  )
  return data.user
}

export async function logoutAccount() {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  } catch {
    /* ignore */
  }
}

export function startOAuth(provider) {
  window.location.assign(`/api/auth/${provider}`)
}

export function isSignedIn(user) {
  return Boolean(user?.id && !user.needsUsername)
}

export async function fetchLeaderboard(sort) {
  const res = await fetch(`/api/leaderboard?sort=${encodeURIComponent(sort)}`, {
    credentials: 'include',
  })
  const data = await parse(res)
  return data.setups || []
}

export async function voteSetup(id) {
  const data = await parse(
    await fetch(`/api/leaderboard/${id}/vote`, {
      method: 'POST',
      credentials: 'include',
      headers: jsonHeaders,
    })
  )
  return data.setup
}

export async function submitToBoard(payload) {
  const data = await parse(
    await fetch('/api/leaderboard', {
      method: 'POST',
      credentials: 'include',
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    })
  )
  return data.setup
}
