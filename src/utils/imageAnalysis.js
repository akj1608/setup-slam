function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)))
}

function rgbToHsl(r, g, b) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h
  let s
  const l = (max + min) / 2

  if (max === min) {
    h = s = 0
  } else {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      default:
        h = ((r - g) / d + 4) / 6
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 }
}

function luminance(r, g, b) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

function fnv1a(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

const SAMPLE_WIDTH = 256

function getCanonicalPixels(image) {
  const canvas = document.createElement('canvas')
  const scale = SAMPLE_WIDTH / image.width
  canvas.width = SAMPLE_WIDTH
  canvas.height = Math.max(32, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

export async function analyzeDeskImage(imageSrc) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        resolve(scoreCanonicalImage(img))
      } catch (err) {
        reject(err)
      }
    }
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = imageSrc
  })
}

export function scoreCanonicalImage(img) {
  const data = getCanonicalPixels(img)
  const pixels = data.data
  const width = data.width
  const height = data.height
  const count = width * height

  let sumL = 0
  let sumL2 = 0
  let sumSat = 0
  let warmPixels = 0
  let coolPixels = 0
  let shadows = 0
  let highlights = 0
  let leftL = 0
  let rightL = 0
  let topL = 0
  let bottomL = 0
  let leftN = 0
  let rightN = 0
  let topN = 0
  let bottomN = 0
  let edgeSum = 0
  let edgeN = 0
  let surfaceEdge = 0
  let surfaceN = 0
  const colorCounts = {}
  const lumBins = new Array(16).fill(0)
  const hueBins = new Array(12).fill(0)

  const midX = Math.floor(width / 2)
  const midY = Math.floor(height / 2)
  const surfaceY0 = Math.floor(height * 0.48)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]
      const L = luminance(r, g, b)
      const hsl = rgbToHsl(r, g, b)

      sumL += L
      sumL2 += L * L
      sumSat += hsl.s
      if (L < 0.08) shadows++
      if (L > 0.94) highlights++
      lumBins[Math.min(15, Math.floor(L * 16))]++
      if (hsl.s > 12) hueBins[Math.min(11, Math.floor(hsl.h / 30))]++

      if (hsl.h <= 50 || hsl.h >= 330) warmPixels++
      else if (hsl.h >= 170 && hsl.h <= 260) coolPixels++

      if (x < midX) {
        leftL += L
        leftN++
      } else {
        rightL += L
        rightN++
      }
      if (y < midY) {
        topL += L
        topN++
      } else {
        bottomL += L
        bottomN++
      }

      const q = `${Math.round(r / 32) * 32},${Math.round(g / 32) * 32},${Math.round(b / 32) * 32}`
      colorCounts[q] = (colorCounts[q] || 0) + 1

      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
        const n =
          (pixels[((y - 1) * width + x) * 4] +
            pixels[((y + 1) * width + x) * 4] +
            pixels[(y * width + (x - 1)) * 4] +
            pixels[(y * width + (x + 1)) * 4]) /
          4
        const edge = Math.abs(r - n)
        edgeSum += edge
        edgeN++
        if (y >= surfaceY0) {
          surfaceEdge += edge
          surfaceN++
        }
      }
    }
  }

  const meanL = sumL / count
  const variance = Math.max(0, sumL2 / count - meanL * meanL)
  const stdL = Math.sqrt(variance)
  const avgSat = sumSat / count
  const shadowFrac = shadows / count
  const highlightFrac = highlights / count
  const edgeMean = edgeN ? edgeSum / edgeN : 0
  const surfaceEdgeMean = surfaceN ? surfaceEdge / surfaceN : edgeMean
  const warmRatio = warmPixels / (warmPixels + coolPixels + 1)
  const leftMean = leftN ? leftL / leftN : meanL
  const rightMean = rightN ? rightL / rightN : meanL
  const topMean = topN ? topL / topN : meanL
  const bottomMean = bottomN ? bottomL / bottomN : meanL
  const lrGap = Math.abs(leftMean - rightMean)
  const tbGap = Math.abs(topMean - bottomMean)
  const aspectRatio = img.width / img.height

  const sortedColors = Object.entries(colorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key]) => {
      const [r, g, b] = key.split(',').map(Number)
      return {
        r,
        g,
        b,
        hex: `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`,
      }
    })

  const lightingScore = clamp(
    92 -
      Math.abs(meanL - 0.46) * 125 -
      shadowFrac * 90 -
      highlightFrac * 110 -
      (stdL < 0.07 ? 10 : 0) -
      (stdL > 0.34 ? 8 : 0)
  )

  const organizationScore = clamp(102 - (surfaceEdgeMean - 5.5) * 2.15 - (edgeMean > 28 ? 8 : 0))

  const paletteCount = sortedColors.length
  const satPenalty = avgSat < 12 ? (12 - avgSat) * 1.6 : avgSat > 48 ? (avgSat - 48) * 0.9 : 0
  const aestheticsScore = clamp(58 + Math.min(22, avgSat * 0.55) + (paletteCount >= 3 ? 8 : 0) - satPenalty)

  const balanceScore = clamp(94 - lrGap * 95 - tbGap * 35 - Math.abs(0.5 - warmRatio) * 18)

  const overall = clamp(
    lightingScore * 0.28 + organizationScore * 0.26 + aestheticsScore * 0.24 + balanceScore * 0.22
  )

  const tags = []
  if (meanL < 0.34) tags.push('dark')
  if (meanL > 0.62) tags.push('bright')
  if (organizationScore < 48) tags.push('cluttered')
  if (organizationScore > 72) tags.push('minimal')
  if (warmRatio > 0.56) tags.push('cozy')
  if (warmRatio < 0.38) tags.push('cool-toned')
  if (avgSat > 36) tags.push('colorful')
  if (aspectRatio > 1.5) tags.push('wide-setup')
  if (aspectRatio < 0.82) tags.push('vertical')
  if (lightingScore >= 70 && organizationScore >= 65) tags.push('remote-work')

  const fingerprint = fnv1a(
    lumBins.map((n) => Math.round((n / count) * 1000)).join(',') +
      '|' +
      hueBins.map((n) => Math.round((n / count) * 500)).join(',') +
      `|${overall}|${lightingScore}|${organizationScore}|${aestheticsScore}|${balanceScore}`
  )

  const vibe =
    tags.includes('dark') && tags.includes('cluttered')
      ? 'cave'
      : tags.includes('minimal')
        ? 'minimal'
        : tags.includes('cozy')
          ? 'cozy'
          : tags.includes('cool-toned')
            ? 'clinical'
            : tags.includes('colorful')
              ? 'loud'
              : 'workstation'

  const insights = generateInsights({
    meanL,
    lightingScore,
    organizationScore,
    aestheticsScore,
    balanceScore,
    warmRatio,
    avgSat,
    aspectRatio,
    lrGap,
    shadowFrac,
    highlightFrac,
  })

  return {
    dimensions: { width: img.width, height: img.height },
    scores: {
      overall,
      lighting: lightingScore,
      organization: organizationScore,
      aesthetics: aestheticsScore,
      balance: balanceScore,
    },
    metrics: {
      brightness: Number(meanL.toFixed(4)),
      saturation: Number(avgSat.toFixed(2)),
      clutter: Number(surfaceEdgeMean.toFixed(2)),
      warmRatio: Number(warmRatio.toFixed(4)),
      aspectRatio: Number(aspectRatio.toFixed(4)),
      stdLuminance: Number(stdL.toFixed(4)),
    },
    fingerprint,
    dominantColors: sortedColors,
    tags,
    insights,
    summary: buildSummary({ overall, lightingScore, organizationScore, aestheticsScore, vibe }),
    detectedItems: [],
    vibe,
    source: 'pixel',
  }
}

function buildSummary({ overall, lightingScore, organizationScore, aestheticsScore, vibe }) {
  const weakest =
    lightingScore <= organizationScore && lightingScore <= aestheticsScore
      ? 'lighting'
      : organizationScore <= aestheticsScore
        ? 'organization'
        : 'aesthetics'
  return `${overall}/100 on a ${vibe} desk. The number comes from the pixels in this photo — lighting, surface clutter, color, and left/right weight — not a new opinion each time you upload. Weakest line: ${weakest}.`
}

function generateInsights({
  meanL,
  lightingScore,
  organizationScore,
  aestheticsScore,
  balanceScore,
  warmRatio,
  avgSat,
  aspectRatio,
  lrGap,
  shadowFrac,
  highlightFrac,
}) {
  const insights = []

  if (lightingScore < 45) {
    insights.push({
      type: 'warning',
      title: 'The room is underexposed',
      detail:
        meanL < 0.3
          ? 'Most of the frame is shadow. A lamp or bias light will move this number more than a new monitor.'
          : 'Light is uneven. Lift the dark side of the desk before you buy more gear.',
    })
  } else if (highlightFrac > 0.08) {
    insights.push({
      type: 'info',
      title: 'Hot spots in the frame',
      detail: 'A window or lamp is blowing out part of the photo. The desk may look better in person than this score suggests.',
    })
  } else if (lightingScore >= 70) {
    insights.push({
      type: 'success',
      title: 'Lighting is in the usable band',
      detail: 'Mean brightness is where long sessions usually feel fine. Don’t “fix” this with RGB unless you want the vibe.',
    })
  }

  if (organizationScore < 50) {
    insights.push({
      type: 'warning',
      title: 'The surface is busy',
      detail: 'Edge density on the lower half of the photo is high — cables, piles, or too many objects in frame.',
    })
  } else if (organizationScore >= 72) {
    insights.push({
      type: 'success',
      title: 'The desk reads as intentional',
      detail: 'Low visual noise on the work surface. Keep it. One extra object will show.',
    })
  }

  if (lrGap > 0.12) {
    insights.push({
      type: 'info',
      title: 'Weight sits on one side',
      detail: `Left and right of the photo don’t match (${Math.round(lrGap * 100)}% luminance gap). A plant or lamp on the empty side is the cheap fix.`,
    })
  } else if (balanceScore >= 75) {
    insights.push({
      type: 'success',
      title: 'The frame is fairly even',
      detail: 'Visual weight isn’t collapsing to one corner. That’s rarer than people think.',
    })
  }

  if (avgSat < 14) {
    insights.push({
      type: 'info',
      title: 'Almost no color',
      detail: 'A plant, mat, or warm lamp will move aesthetics without a full restyle.',
    })
  } else if (aestheticsScore >= 70) {
    insights.push({
      type: 'success',
      title: 'Palette is doing work',
      detail: warmRatio > 0.55 ? 'Warm tones are carrying the mood.' : 'The colors hold together. Don’t add five more.',
    })
  }

  if (shadowFrac > 0.22) {
    insights.push({
      type: 'warning',
      title: 'Crushed blacks',
      detail: 'A large share of pixels are near black. The score will stay low until the room has a second light.',
    })
  }

  if (aspectRatio > 1.6) {
    insights.push({
      type: 'info',
      title: 'Wide shot',
      detail: 'You’re showing the whole station. Overlays for under-desk gear will actually fit.',
    })
  }

  return insights
}

export function getScoreColor(score) {
  if (score >= 75) return '#34d399'
  if (score >= 50) return '#fbbf24'
  return '#f87171'
}

export function getScoreLabel(score) {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 50) return 'Fair'
  return 'Needs work'
}
