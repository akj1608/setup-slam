import { analyzeDeskImage } from './imageAnalysis'

function clampScore(n) {
  const value = Number(n)
  if (!Number.isFinite(value)) return 50
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function normalizeAnalysis(result) {
  const scores = result?.scores || {}
  return {
    ...result,
    scores: {
      overall: clampScore(scores.overall),
      lighting: clampScore(scores.lighting),
      organization: clampScore(scores.organization),
      aesthetics: clampScore(scores.aesthetics),
      balance: clampScore(scores.balance),
    },
    tags: Array.isArray(result?.tags) ? result.tags : [],
    insights: Array.isArray(result?.insights) ? result.insights : [],
    detectedItems: Array.isArray(result?.detectedItems) ? result.detectedItems : [],
    dominantColors: Array.isArray(result?.dominantColors) ? result.dominantColors : [],
    summary: result?.summary || '',
    vibe: result?.vibe || '',
    metrics: result?.metrics || {},
    fingerprint: result?.fingerprint || '',
    source: 'pixel',
  }
}

export async function analyzeSetup(imageSrc) {
  return normalizeAnalysis(await analyzeDeskImage(imageSrc))
}
