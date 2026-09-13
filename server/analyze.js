const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions'
const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models'
const VISION_MODEL = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.6-27b'
const GEMINI_VISION_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash'

const ANALYSIS_PROMPT = `You are an expert desk setup analyst for Setup Slam. Analyze this desk/workspace photo and return ONLY valid JSON (no markdown, no code fences) with this exact structure:

{
  "scores": {
    "overall": <0-100>,
    "lighting": <0-100>,
    "organization": <0-100>,
    "aesthetics": <0-100>,
    "balance": <0-100>
  },
  "tags": ["tag1", "tag2"],
  "dominantColors": [
    { "hex": "#rrggbb", "name": "color name" }
  ],
  "insights": [
    { "type": "success|warning|info", "title": "short title", "detail": "1-2 sentence explanation" }
  ],
  "summary": "2-3 sentence overview of the setup",
  "detectedItems": ["monitor", "laptop", "etc"],
  "vibe": "one word vibe like minimal/gaming/cozy/professional"
}

Scoring guide:
- lighting: ambient light quality, screen glare risk, bias lighting presence
- organization: cable visibility, clutter, desk surface usage
- aesthetics: visual appeal, color harmony, intentional design
- balance: symmetry, ergonomic layout, visual weight distribution
- overall: weighted average reflecting real desk setup quality

Tags should use kebab-case like: dark, bright, cluttered, minimal, cozy, cool-toned, gaming, professional, wide-setup

Be specific to what you SEE in the image. Provide 3-5 insights.`

function parseAnalysisJSON(text) {
  if (!text) throw new Error('Empty AI analysis response')
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1) throw new Error('No JSON found in AI response')
  return JSON.parse(cleaned.slice(start, end + 1))
}

function normalizeAnalysis(raw, dimensions) {
  const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 50)))

  const scores = {
    overall: clamp(raw.scores?.overall),
    lighting: clamp(raw.scores?.lighting),
    organization: clamp(raw.scores?.organization),
    aesthetics: clamp(raw.scores?.aesthetics),
    balance: clamp(raw.scores?.balance),
  }

  const dominantColors = (raw.dominantColors || []).slice(0, 5).map((c) => {
    const hex = c.hex?.startsWith('#') ? c.hex : `#${c.hex || '888888'}`
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return { r, g, b, hex, name: c.name }
  })

  const insights = (raw.insights || []).slice(0, 6).map((i) => ({
    type: ['success', 'warning', 'info'].includes(i.type) ? i.type : 'info',
    title: i.title || 'Insight',
    detail: i.detail || '',
  }))

  return {
    dimensions,
    scores,
    tags: (raw.tags || []).map((t) => t.toLowerCase().replace(/\s+/g, '-')),
    dominantColors,
    insights,
    summary: raw.summary || '',
    detectedItems: raw.detectedItems || [],
    vibe: raw.vibe || '',
    source: 'ai',
    metrics: {},
  }
}

async function analyzeWithGroqVision(imageBase64, mimeType, dimensions) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('Groq API key not configured')

  const dataUrl = imageBase64.startsWith('data:')
    ? imageBase64
    : `data:${mimeType || 'image/jpeg'};base64,${imageBase64}`

  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: ANALYSIS_PROMPT },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
      temperature: 0.3,
      max_tokens: 1500,
      response_format: { type: 'json_object' },
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Groq vision error (${res.status})`)
  }

  const data = await res.json()
  const text = data.choices?.[0]?.message?.content
  const parsed = parseAnalysisJSON(text)
  return { ...normalizeAnalysis(parsed, dimensions), aiModel: VISION_MODEL, aiProvider: 'groq' }
}

async function analyzeWithGeminiVision(imageBase64, mimeType, dimensions) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('Gemini API key not configured')

  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '')

  const url = `${GEMINI_API}/${GEMINI_VISION_MODEL}:generateContent?key=${apiKey}`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: ANALYSIS_PROMPT },
          { inline_data: { mime_type: mimeType || 'image/jpeg', data: base64Data } },
        ],
      }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1500,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Gemini vision error (${res.status})`)
  }

  const data = await res.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  const parsed = parseAnalysisJSON(text)
  return { ...normalizeAnalysis(parsed, dimensions), aiModel: GEMINI_VISION_MODEL, aiProvider: 'gemini' }
}

export async function analyzeSetupWithAI(imageBase64, mimeType, dimensions) {
  if (process.env.GROQ_API_KEY) {
    try {
      return await analyzeWithGroqVision(imageBase64, mimeType, dimensions)
    } catch (err) {
      console.error('Groq vision failed:', err.message)
      if (process.env.GEMINI_API_KEY) {
        return analyzeWithGeminiVision(imageBase64, mimeType, dimensions)
      }
      throw err
    }
  }

  if (process.env.GEMINI_API_KEY) {
    return analyzeWithGeminiVision(imageBase64, mimeType, dimensions)
  }

  throw new Error('No AI provider configured for vision analysis')
}
