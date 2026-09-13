const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models'
const IMAGE_GEN_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.0-flash-preview-image-generation'

function buildPreviewPrompt(products, stylePreset) {
  const productList = products.map((p) => `- ${p.name}: ${p.description}`).join('\n')

  return `You are a photorealistic image editor for desk setup previews.

Edit this desk/workspace photo to realistically show these upgrades added to the setup:

${productList}

${stylePreset ? `Apply a "${stylePreset}" aesthetic style to the overall look.` : ''}

Rules:
- Keep the same room, desk, camera angle, and existing items
- Add the new products naturally and realistically (proper scale, lighting, shadows)
- RGB LED strip should glow behind the monitor
- Plants should look real on the desk
- Cable management should look cleaner if cable products are included
- Do NOT change the fundamental layout — only ADD/IMPROVE
- Output a single photorealistic image of the upgraded setup`
}

export async function generatePreviewImage(imageBase64, mimeType, products, stylePreset) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return null

  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '')
  const prompt = buildPreviewPrompt(products, stylePreset)

  const url = `${GEMINI_API}/${IMAGE_GEN_MODEL}:generateContent?key=${apiKey}`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType || 'image/jpeg', data: base64Data } },
        ],
      }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Gemini image gen error (${res.status})`)
  }

  const data = await res.json()
  const parts = data.candidates?.[0]?.content?.parts || []

  for (const part of parts) {
    if (part.inlineData?.data) {
      const mime = part.inlineData.mimeType || 'image/png'
      return `data:${mime};base64,${part.inlineData.data}`
    }
  }

  return null
}
