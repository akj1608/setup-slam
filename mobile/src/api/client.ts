import { getApiBaseUrl } from '../config'
import type { SetupAnalysis } from '../types'

const API = getApiBaseUrl()

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `Request failed (${res.status})`)
    ;(err as Error & { fallback?: boolean }).fallback = (data as { fallback?: boolean }).fallback
    throw err
  }
  return data as T
}

export async function checkAIStatus() {
  try {
    const res = await fetch(`${API}/api/chat/status`)
    if (!res.ok) return { configured: false }
    return res.json()
  } catch {
    return { configured: false }
  }
}

export async function analyzeSetupImage(
  base64: string,
  mimeType: string,
  dimensions: { width: number; height: number }
): Promise<SetupAnalysis> {
  const data = await postJson<{ analysis: SetupAnalysis }>('/api/analyze', {
    image: base64,
    mimeType,
    dimensions,
  })
  return data.analysis
}

export async function fetchRoast(context: Record<string, unknown>): Promise<string> {
  const data = await postJson<{ roast: string }>('/api/roast', { context })
  return data.roast
}

export function createFallbackAnalysis(): SetupAnalysis {
  return {
    scores: { overall: 62, lighting: 58, organization: 55, aesthetics: 68, balance: 65 },
    metrics: { brightness: 0.45, saturation: 28, warmth: 0.52, clutter: 0.42 },
    tags: ['cozy', 'cluttered'],
    insights: [
      'Cable management could use attention',
      'Ambient lighting would improve the mood',
      'Good monitor placement overall',
    ],
    summary:
      'A functional workspace with room to level up. Focus on lighting and cable organization for the biggest visual wins.',
    vibe: 'work in progress',
    detectedItems: ['monitor', 'keyboard', 'mouse'],
    dominantColors: ['#2a2a35', '#8b7cff', '#e8e8f0'],
    source: 'offline',
  }
}

export function pickOfflineRoast(analysis: SetupAnalysis): string {
  const { scores, vibe, detectedItems = [] } = analysis
  const stuff = detectedItems.slice(0, 2).join(' and ') || 'your gear'
  const vibeLine = vibe ? `Very "${vibe}" of you.` : ''

  if (scores.organization < 45) {
    return `**your cables have formed a union**\n\n${stuff} is sitting there while cables plan something behind the monitor. Organization at ${scores.organization}?\n\n${vibeLine} A cable tray costs less than your dignity.`
  }
  if (scores.lighting < 45) {
    return `**summoning something in the dark**\n\nLighting at ${scores.lighting}. ${stuff} in a dungeon with WiFi.\n\n${vibeLine} One LED strip. Anything.`
  }
  if (scores.overall >= 75) {
    return `**almost respectable**\n\n${scores.overall}/100 — ${stuff} is carrying the team.\n\n${vibeLine} One good purchase from cooking.`
  }
  return `**functional. forgettable.**\n\n${scores.overall}/100 — ${stuff} in a desk that screams "I'll upgrade eventually."\n\n${vibeLine}`
}
