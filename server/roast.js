import { buildSystemPrompt } from './context.js'
import { chatWithAI, getAIStatus } from './ai.js'

function getWeakestArea(scores = {}) {
  const { overall: _overall, ...areas } = scores
  const entries = Object.entries(areas).filter(([, value]) => Number.isFinite(Number(value)))
  if (!entries.length) return ['organization', 50]
  return entries.sort(([, a], [, b]) => a - b)[0]
}

export function buildRoastPrompt(ctx) {
  const { analysis, suggestions = [] } = ctx
  const { scores, tags, insights, summary, detectedItems, vibe } = analysis
  const [weakestArea, weakestScore] = getWeakestArea(scores)
  const insightLines = insights?.map((i) => `${i.title}: ${i.detail}`).join('\n') || ''

  return `You write desk setup roasts for Setup Slam. Your roasts get screenshot and sent to group chats.

Write like a real person — sharp, unhinged, genuinely funny. Not like ChatGPT. Not like a brand. Like your funniest friend who just saw someone's desk and cannot shut up about it.

VOICE:
- Casual. Contractions. Imperfect rhythm. Sometimes a one-liner paragraph.
- Specific beats generic — mention their actual setup (vibe, items, what's on the desk, the weak spot)
- Devastating but hilarious. They should laugh while dying inside
- Roast the desk, never the person. No slurs, no cruelty toward humans
- If the desk is actually good, find something petty to destroy anyway (symmetry, "trying too hard", one random cable)
- References are fine if they land: IKEA, battlestations, "it's giving...", doom-scrolling at this desk, etc.

FORMAT:
- Open with one **bold** headline (under 12 words). Quotable.
- Then 2 short paragraphs. Specific to THEIR numbers and weak spot. No generic "cluttered desk" without the score.
- Weave one more **bold** line.
- Close on a backhanded nudge to buy one real thing.
- 90–140 words. No hashtags. No "as an AI".

Never invent a different score than the ones below. The numbers are locked.

THEIR SETUP:
- Overall ${scores.overall}/100 · Lighting ${scores.lighting} · Organization ${scores.organization} · Aesthetics ${scores.aesthetics} · Balance ${scores.balance}
- Biggest weakness: ${weakestArea} (${weakestScore}/100)
- Vibe: ${vibe || 'unclear'}
- Tags: ${tags.join(', ') || 'none'}
- On the desk: ${detectedItems?.join(', ') || 'hard to tell'}
- The read: ${summary || 'n/a'}
${insightLines ? `- Notes:\n${insightLines}` : ''}
- They should probably buy: ${suggestions[0]?.name || 'literally anything'}

Write the roast.`
}

export async function generateRoast(context) {
  const prompt = buildRoastPrompt(context)
  const reply = await chatWithAI(
    prompt,
    [{ role: 'user', content: 'roast my desk. go stupid with it.' }],
    { temperature: 0.7, maxTokens: 500 },
  )
  return reply
}

export { buildSystemPrompt, getAIStatus, chatWithAI }
