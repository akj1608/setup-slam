const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

function luminance(data, x, y, w) {
  const i = (y * w + x) * 4
  return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
}

export function estimateScene(img) {
  const sampleW = 160
  const scale = sampleW / img.width
  const w = sampleW
  const h = Math.max(24, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)

  const start = Math.floor(h * 0.45)
  const end = Math.floor(h * 0.94)
  let bestRow = Math.floor(h * 0.74)
  let bestEnergy = -1

  for (let y = start; y < end; y++) {
    let energy = 0
    for (let x = 2; x < w - 2; x++) {
      energy += Math.abs(luminance(data, x, y, w) - luminance(data, x - 2, y, w))
      energy += Math.abs(luminance(data, x, y, w) - luminance(data, x, Math.max(0, y - 1), w)) * 0.45
    }
    const preferLower = 0.55 + (y / h)
    const score = energy * preferLower
    if (score > bestEnergy) {
      bestEnergy = score
      bestRow = y
    }
  }

  const surfaceTop = clamp(bestRow / h, 0.44, 0.82)
  const surfaceBottom = clamp(surfaceTop + 0.22, surfaceTop + 0.14, 0.98)

  let subjectCx = 0.5
  let subjectCy = clamp(surfaceTop - 0.22, 0.18, 0.48)
  let maxContrast = -1
  const y0 = Math.floor(h * 0.08)
  const y1 = Math.floor(h * surfaceTop)
  for (let y = y0; y < y1; y += 3) {
    for (let x = Math.floor(w * 0.15); x < Math.floor(w * 0.85); x += 3) {
      const c = Math.abs(luminance(data, x, y, w) - luminance(data, Math.min(w - 1, x + 4), y, w))
      if (c > maxContrast) {
        maxContrast = c
        subjectCx = x / w
        subjectCy = y / h
      }
    }
  }

  const surfaceH = surfaceBottom - surfaceTop
  const kind = surfaceTop >= 0.6 ? 'closeup' : 'wide'

  return {
    kind,
    surface: {
      x0: kind === 'closeup' ? 0.08 : 0.05,
      x1: kind === 'closeup' ? 0.92 : 0.95,
      y0: surfaceTop,
      y1: surfaceBottom,
      cx: 0.5,
      cy: (surfaceTop + surfaceBottom) / 2,
      w: kind === 'closeup' ? 0.84 : 0.9,
      h: surfaceH,
    },
    subject: {
      cx: clamp(subjectCx, 0.28, 0.72),
      cy: clamp(subjectCy, 0.16, surfaceTop - 0.04),
      top: clamp(subjectCy - 0.18, 0.04, 0.3),
      bottom: surfaceTop,
    },
  }
}

export function resolvePlacement(product, scene) {
  const position = product.overlay?.position || 'desk-corner'
  const { surface, subject, kind } = scene
  const close = kind === 'closeup'
  const scale = close ? 0.72 : 1

  switch (position) {
    case 'desk-surface':
      return {
        x: surface.cx,
        y: surface.cy + 0.02,
        width: surface.w * (close ? 0.78 : 0.9),
        height: surface.h * 0.82,
        fit: 'cover',
        opacity: 0.42,
        mode: 'mat',
        align: 'center',
      }
    case 'desk-left':
    case 'desk-left-front':
      return {
        x: surface.x0 + (close ? 0.14 : 0.1),
        y: surface.y1 - 0.01,
        width: (close ? 0.2 : 0.16) * scale,
        align: 'bottom',
      }
    case 'desk-left-back':
      return {
        x: surface.x0 + (close ? 0.16 : 0.12),
        y: surface.y0 + surface.h * 0.28,
        width: (close ? 0.14 : 0.12) * scale,
        align: 'bottom',
      }
    case 'desk-right-front':
      return {
        x: close ? 0.82 : surface.x1 - 0.14,
        y: Math.min(0.94, surface.y1 - 0.01),
        width: (close ? 0.09 : 0.1) * scale,
        align: 'bottom',
      }
    case 'desk-front-center':
      return {
        x: surface.cx,
        y: surface.y1 - 0.02,
        width: (close ? 0.42 : 0.38) * scale,
        align: 'bottom',
      }
    case 'desk-right':
    case 'desk-corner':
      return {
        x: close ? 0.86 : surface.x1 - 0.09,
        y: Math.min(0.93, surface.y1 - 0.01),
        width: (close ? 0.11 : 0.14) * scale,
        align: 'bottom',
      }
    case 'desk-platform':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : {
            x: surface.cx,
            y: surface.cy,
            width: surface.w * 0.72,
            height: surface.h * 0.55,
            align: 'center',
            opacity: 0.55,
          }
    case 'desk-edge':
      return {
        x: surface.x0 + 0.16,
        y: surface.y0 + 0.04,
        width: 0.08 * scale,
        align: 'bottom',
      }
    case 'monitor-back':
    case 'monitor-behind':
      return { mode: 'glow', x: subject.cx, y: subject.cy, width: 0.55 }
    case 'monitor':
    case 'monitor-base':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : {
            x: subject.cx,
            y: subject.bottom - 0.02,
            width: 0.34,
            align: 'bottom',
          }
    case 'monitor-top':
      return {
        x: subject.cx,
        y: subject.top + 0.02,
        width: 0.09 * scale,
        align: 'bottom',
      }
    case 'monitor-bezel-top':
      return {
        x: subject.cx,
        y: subject.top + 0.015,
        width: 0.28 * scale,
        height: 0.018,
        align: 'bottom',
      }
    case 'mic-arm':
      return {
        x: clamp(subject.cx - 0.22, 0.12, 0.42),
        y: subject.cy + 0.02,
        width: 0.12 * scale,
        align: 'bottom',
      }
    case 'wall-behind':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : {
            x: clamp(subject.cx + 0.32, 0.58, 0.86),
            y: clamp(subject.top - 0.02, 0.08, 0.28),
            width: 0.16,
            align: 'bottom',
            opacity: 0.88,
          }
    case 'wall-left':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : {
            x: clamp(surface.x0 + 0.08, 0.06, 0.22),
            y: clamp(subject.cy - 0.08, 0.16, 0.4),
            width: 0.18,
            align: 'bottom',
            opacity: 0.85,
          }
    case 'floor-left':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : { x: 0.16, y: 0.94, width: 0.14, align: 'bottom', opacity: 0.8 }
    case 'monitor-sides':
      return {
        positions: [
          { x: clamp(subject.cx - 0.28, 0.12, 0.4), y: subject.cy + 0.06, width: 0.1 * scale, align: 'bottom' },
          { x: clamp(subject.cx + 0.28, 0.6, 0.88), y: subject.cy + 0.06, width: 0.1 * scale, align: 'bottom' },
        ],
      }
    case 'desk-under':
    case 'desk-under-left':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : {
            x: position === 'desk-under-left' ? surface.x0 + 0.16 : surface.cx,
            y: surface.y1 + 0.04,
            width: 0.28,
            opacity: 0.7,
            align: 'top',
          }
    case 'floor':
      return close
        ? { skipPhoto: true, mode: 'none' }
        : { x: 0.5, y: 0.92, width: 0.28, align: 'bottom', opacity: 0.85 }
    default:
      return {
        x: surface.x1 - 0.1,
        y: surface.y1 - 0.02,
        width: 0.13 * scale,
        align: 'bottom',
      }
  }
}

const BUMPS = {
  lighting: { lighting: 9, aesthetics: 4, overall: 4 },
  organization: { organization: 11, aesthetics: 3, overall: 4 },
  aesthetics: { aesthetics: 8, balance: 3, overall: 3 },
  ergonomics: { balance: 7, overall: 3 },
  audio: { aesthetics: 3, overall: 2 },
  productivity: { balance: 4, overall: 2 },
  wellness: { aesthetics: 4, balance: 2, overall: 2 },
}

export function estimatePreviewScores(original, products) {
  const scores = { ...original.scores }
  const seen = new Set()

  for (const product of products) {
    if (seen.has(product.category)) continue
    seen.add(product.category)
    const bump = BUMPS[product.category]
    if (!bump) continue
    for (const [key, amount] of Object.entries(bump)) {
      scores[key] = clamp(Math.round(scores[key] + amount), 0, 100)
    }
  }

  scores.overall = clamp(
    Math.round(
      scores.lighting * 0.25 +
        scores.organization * 0.25 +
        scores.aesthetics * 0.25 +
        scores.balance * 0.15 +
        scores.overall * 0.1
    ),
    0,
    100
  )

  const names = products.slice(0, 3).map((p) => p.name)
  const extra = products.length > 3 ? ` +${products.length - 3} more` : ''

  return {
    scores,
    summary: names.length
      ? `Mockup of ${names.join(', ')}${extra} on your photo — same room, same angle.`
      : '',
    source: 'estimate',
  }
}
