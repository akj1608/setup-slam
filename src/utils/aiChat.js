import { answerSetupQuestion } from './setupQA'

const API_BASE = '/api'

export async function checkAIStatus() {
  try {
    const res = await fetch(`${API_BASE}/chat/status`)
    if (!res.ok) return { configured: false }
    return res.json()
  } catch {
    return { configured: false }
  }
}

export async function askAI(message, { history, context }) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history, context }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (data.fallback) {
      return {
        reply: answerSetupQuestion(message, context, history),
        source: 'fallback',
        error: data.error || data.message,
      }
    }
    throw new Error(data.error || `Request failed (${res.status})`)
  }

  return {
    reply: data.reply,
    source: 'ai',
    provider: data.provider,
    model: data.model,
  }
}

export async function getRoast(context) {
  const res = await fetch(`${API_BASE}/roast`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ context }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const error = new Error(data.error || 'Roast failed')
    error.fallback = Boolean(data.fallback)
    throw error
  }

  return data.roast
}
