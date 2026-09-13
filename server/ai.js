const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions'
const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models'

const PROVIDERS = {
  groq: {
    model: process.env.GROQ_MODEL || 'groq/compound-mini',
    key: () => process.env.GROQ_API_KEY,
  },
  gemini: {
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    key: () => process.env.GEMINI_API_KEY,
  },
}

function resolveProvider() {
  const preferred = process.env.AI_PROVIDER?.toLowerCase()

  if (preferred === 'groq' && PROVIDERS.groq.key()) return 'groq'
  if (preferred === 'gemini' && PROVIDERS.gemini.key()) return 'gemini'
  if (PROVIDERS.groq.key()) return 'groq'
  if (PROVIDERS.gemini.key()) return 'gemini'
  return null
}

export function getAIStatus() {
  const provider = resolveProvider()
  if (!provider) {
    return { configured: false, provider: null, model: null }
  }
  return {
    configured: true,
    provider,
    model: PROVIDERS[provider].model,
  }
}

async function chatGroq(systemPrompt, messages, options = {}) {
  const apiKey = PROVIDERS.groq.key()
  const model = PROVIDERS.groq.model
  const temperature = options.temperature ?? 0.7

  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      temperature,
      max_tokens: options.maxTokens ?? 1024,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Groq API error (${res.status})`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() || 'Sorry, I could not generate a response.'
}

async function chatGemini(systemPrompt, messages, options = {}) {
  const apiKey = PROVIDERS.gemini.key()
  const model = PROVIDERS.gemini.model
  const temperature = options.temperature ?? 0.7

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  const url = `${GEMINI_API}/${model}:generateContent?key=${apiKey}`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature,
        maxOutputTokens: options.maxTokens ?? 1024,
      },
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Gemini API error (${res.status})`)
  }

  const data = await res.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  return text?.trim() || 'Sorry, I could not generate a response.'
}

export async function chatWithAI(systemPrompt, messages, options = {}) {
  const provider = resolveProvider()
  if (!provider) throw new Error('No AI provider configured')

  if (provider === 'groq') return chatGroq(systemPrompt, messages, options)
  if (provider === 'gemini') return chatGemini(systemPrompt, messages, options)

  throw new Error('Unknown AI provider')
}
