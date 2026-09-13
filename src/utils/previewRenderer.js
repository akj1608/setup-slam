import { STYLE_PRESETS } from '../data/products'
import { estimateScene, resolvePlacement } from './sceneLayout'

const imageCache = new Map()
const cutoutCache = new Map()
const sceneCache = new Map()
const SCENE_VERSION = 5

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src)
  const promise = new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`))
    img.src = src
  })
  imageCache.set(src, promise)
  return promise
}

function colorDist(data, i, br, bg, bb) {
  const dr = data[i] - br
  const dg = data[i + 1] - bg
  const db = data[i + 2] - bb
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

function createCutout(img) {
  const key = img.src
  if (cutoutCache.has(key)) return cutoutCache.get(key)

  const maxSize = 520
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, width, height)

  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data
  const corners = [0, (width - 1) * 4, (height - 1) * width * 4, ((height - 1) * width + width - 1) * 4]
  let br = 0
  let bg = 0
  let bb = 0
  for (const c of corners) {
    br += data[c]
    bg += data[c + 1]
    bb += data[c + 2]
  }
  br /= 4
  bg /= 4
  bb /= 4

  const threshold = 34
  const visited = new Uint8Array(width * height)
  const stack = []

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const idx = y * width + x
    if (visited[idx]) return
    const i = idx * 4
    if (colorDist(data, i, br, bg, bb) > threshold) return
    visited[idx] = 1
    stack.push(idx)
  }

  for (let x = 0; x < width; x++) {
    tryPush(x, 0)
    tryPush(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y)
    tryPush(width - 1, y)
  }

  while (stack.length) {
    const idx = stack.pop()
    const x = idx % width
    const y = (idx / width) | 0
    data[idx * 4 + 3] = 0
    tryPush(x + 1, y)
    tryPush(x - 1, y)
    tryPush(x, y + 1)
    tryPush(x, y - 1)
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x
      const i = idx * 4
      if (data[i + 3] === 0) continue
      let edge = 0
      if (data[((y - 1) * width + x) * 4 + 3] === 0) edge += 1
      if (data[((y + 1) * width + x) * 4 + 3] === 0) edge += 1
      if (data[(y * width + x - 1) * 4 + 3] === 0) edge += 1
      if (data[(y * width + x + 1) * 4 + 3] === 0) edge += 1
      if (edge) data[i + 3] = Math.min(data[i + 3], 255 - edge * 55)
    }
  }

  ctx.putImageData(imageData, 0, 0)
  cutoutCache.set(key, canvas)
  return canvas
}

export function applyStyleFilter(ctx, width, height, filter) {
  if (!filter) return

  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i]
    let g = data[i + 1]
    let b = data[i + 2]

    r = Math.min(255, r * filter.brightness)
    g = Math.min(255, g * filter.brightness)
    b = Math.min(255, b * filter.brightness)

    if (filter.warmth) {
      r = Math.min(255, r + filter.warmth * 1.5)
      b = Math.max(0, b - filter.warmth * 0.8)
    }

    const gray = 0.299 * r + 0.587 * g + 0.114 * b
    r = gray + (r - gray) * filter.saturate
    g = gray + (g - gray) * filter.saturate
    b = gray + (b - gray) * filter.saturate

    const contrastFactor = filter.contrast
    r = Math.min(255, Math.max(0, (r - 128) * contrastFactor + 128))
    g = Math.min(255, Math.max(0, (g - 128) * contrastFactor + 128))
    b = Math.min(255, Math.max(0, (b - 128) * contrastFactor + 128))

    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
  }

  ctx.putImageData(imageData, 0, 0)
}

function drawGlow(ctx, w, h, scene, color) {
  const cx = scene.subject.cx * w
  const cy = scene.subject.cy * h
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  const gradient = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.36)
  gradient.addColorStop(0, `${color}99`)
  gradient.addColorStop(0.45, `${color}33`)
  gradient.addColorStop(1, 'transparent')
  ctx.fillStyle = gradient
  ctx.fillRect(0, scene.subject.top * h, w, scene.surface.y0 * h)
  ctx.restore()
}

function drawLampLight(ctx, w, h, scene, color) {
  const x = (scene.surface.x0 + 0.12) * w
  const y = scene.surface.y0 * h
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  const gradient = ctx.createRadialGradient(x, y, 6, x, y, w * 0.24)
  gradient.addColorStop(0, `${color}aa`)
  gradient.addColorStop(0.55, `${color}33`)
  gradient.addColorStop(1, 'transparent')
  ctx.fillStyle = gradient
  ctx.fillRect(x - w * 0.24, y - h * 0.22, w * 0.48, h * 0.4)
  ctx.restore()
}

function drawMat(ctx, w, h, scene) {
  const x = scene.surface.x0 * w
  const y = scene.surface.y0 * h
  const rw = (scene.surface.x1 - scene.surface.x0) * w
  const rh = (scene.surface.y1 - scene.surface.y0) * h * 0.72
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.globalAlpha = 0.38
  ctx.fillStyle = '#2c2a32'
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y + rh * 0.12, rw, rh, Math.min(18, rw * 0.04))
  else ctx.rect(x, y + rh * 0.12, rw, rh)
  ctx.fill()
  ctx.restore()
}

function drawRingLight(ctx, w, h, scene) {
  const cx = scene.subject.cx * w
  const cy = scene.subject.cy * h
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.lineWidth = Math.max(6, w * 0.01)
  ctx.beginPath()
  ctx.ellipse(cx, cy, w * 0.16, h * 0.13, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function fillRound(ctx, x, y, w, h, r = 6) {
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
  else ctx.rect(x, y, w, h)
  ctx.fill()
}

function drawSilhouette(ctx, canvasW, canvasH, product, spot) {
  if (spot?.skipPhoto || spot?.mode === 'glow' || spot?.mode === 'mat' || spot?.mode === 'none') return
  const type = product.overlay?.type || 'mug'
  const color = product.overlay?.color || '#444'
  const spots = spot.positions || [spot]

  for (const s of spots) {
    const dw = canvasW * (s.width || 0.1)
    const dh = s.height ? canvasH * s.height : dw * 0.72
    const cx = canvasW * s.x
    let by = canvasH * s.y
    if (s.align === 'bottom') by = canvasH * s.y
    else if (s.align === 'top') by = canvasH * s.y + dh
    else by = canvasH * s.y + dh / 2

    ctx.save()
    ctx.globalAlpha = s.opacity ?? 0.9
    ctx.shadowColor = 'rgba(0,0,0,0.32)'
    ctx.shadowBlur = Math.max(5, canvasW * 0.008)
    ctx.shadowOffsetY = Math.max(2, canvasH * 0.005)
    ctx.fillStyle = color
    ctx.strokeStyle = color

    const left = cx - dw / 2
    const top = by - dh

    switch (type) {
      case 'lightbar':
        ctx.shadowBlur = 14
        ctx.fillStyle = '#f8f1e3'
        fillRound(ctx, left, top, dw, Math.max(4, dh), 8)
        ctx.globalCompositeOperation = 'screen'
        ctx.fillStyle = 'rgba(255, 246, 220, 0.35)'
        ctx.fillRect(left, by, dw, canvasH * 0.08)
        break
      case 'clip-lamp':
        fillRound(ctx, left + dw * 0.35, top, dw * 0.3, dh * 0.55, 3)
        ctx.beginPath()
        ctx.ellipse(cx, top + dh * 0.18, dw * 0.28, dh * 0.16, 0, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'floor-lamp':
        fillRound(ctx, cx - dw * 0.06, top + dh * 0.15, dw * 0.12, dh * 0.75, 4)
        ctx.beginPath()
        ctx.ellipse(cx, top + dh * 0.18, dw * 0.38, dh * 0.16, 0, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'key-light':
        fillRound(ctx, left, top, dw, dh * 0.7, 8)
        ctx.globalAlpha = 0.35
        ctx.globalCompositeOperation = 'screen'
        ctx.fillStyle = '#fffdf8'
        ctx.fillRect(left - dw * 0.2, top, dw * 1.4, dh)
        break
      case 'mug':
        fillRound(ctx, left + dw * 0.12, top + dh * 0.12, dw * 0.62, dh * 0.78, 8)
        ctx.lineWidth = Math.max(3, dw * 0.08)
        ctx.beginPath()
        ctx.arc(left + dw * 0.78, top + dh * 0.48, dw * 0.18, -0.8, 0.8)
        ctx.stroke()
        break
      case 'notebook':
        fillRound(ctx, left, top + dh * 0.08, dw, dh * 0.84, 4)
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        fillRound(ctx, left + dw * 0.08, top + dh * 0.16, dw * 0.84, dh * 0.08, 2)
        break
      case 'clock':
      case 'timer':
        ctx.beginPath()
        ctx.arc(cx, by - dh / 2, Math.min(dw, dh) / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#f4f4f4'
        ctx.beginPath()
        ctx.arc(cx, by - dh / 2, Math.min(dw, dh) / 2.6, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'mic':
        ctx.beginPath()
        ctx.ellipse(cx + dw * 0.18, top + dh * 0.28, dw * 0.18, dh * 0.22, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.lineWidth = Math.max(3, dw * 0.07)
        ctx.beginPath()
        ctx.moveTo(left, by)
        ctx.quadraticCurveTo(left + dw * 0.1, top + dh * 0.2, cx + dw * 0.1, top + dh * 0.45)
        ctx.stroke()
        break
      case 'frame':
        fillRound(ctx, left, top, dw, dh, 4)
        ctx.fillStyle = '#8aa4c8'
        fillRound(ctx, left + dw * 0.1, top + dh * 0.1, dw * 0.8, dh * 0.8, 2)
        break
      case 'shelf':
        fillRound(ctx, left, by - dh * 0.18, dw, dh * 0.18, 3)
        ctx.globalAlpha = 0.5
        fillRound(ctx, left + dw * 0.08, top, dw * 0.22, dh * 0.7, 4)
        fillRound(ctx, left + dw * 0.4, top + dh * 0.2, dw * 0.2, dh * 0.5, 4)
        break
      case 'humidifier':
      case 'diffuser':
        ctx.beginPath()
        ctx.moveTo(cx - dw * 0.28, by)
        ctx.lineTo(cx - dw * 0.18, top + dh * 0.25)
        ctx.quadraticCurveTo(cx, top, cx + dw * 0.18, top + dh * 0.25)
        ctx.lineTo(cx + dw * 0.28, by)
        ctx.closePath()
        ctx.fill()
        break
      case 'candle':
        fillRound(ctx, left + dw * 0.22, top + dh * 0.35, dw * 0.56, dh * 0.55, 6)
        ctx.fillStyle = '#ffd27a'
        ctx.beginPath()
        ctx.ellipse(cx, top + dh * 0.28, dw * 0.08, dh * 0.14, 0, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'keyboard':
        fillRound(ctx, left, top + dh * 0.25, dw, dh * 0.5, 8)
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 10; c++) {
            fillRound(
              ctx,
              left + dw * 0.06 + c * dw * 0.09,
              top + dh * 0.32 + r * dh * 0.12,
              dw * 0.06,
              dh * 0.08,
              2
            )
          }
        }
        break
      case 'mouse':
        ctx.beginPath()
        ctx.ellipse(cx, by - dh * 0.45, dw * 0.32, dh * 0.42, 0, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'wrist-rest':
        fillRound(ctx, left, top + dh * 0.45, dw, dh * 0.32, 16)
        break
      case 'dock':
        fillRound(ctx, left, top + dh * 0.45, dw, dh * 0.28, 8)
        fillRound(ctx, cx - dw * 0.12, top + dh * 0.1, dw * 0.24, dh * 0.5, 6)
        break
      case 'hub':
        fillRound(ctx, left, top + dh * 0.4, dw, dh * 0.32, 6)
        break
      case 'tray':
        fillRound(ctx, left, top + dh * 0.15, dw, dh * 0.28, 3)
        fillRound(ctx, left + dw * 0.06, top + dh * 0.4, dw * 0.88, dh * 0.28, 3)
        fillRound(ctx, left + dw * 0.12, top + dh * 0.65, dw * 0.76, dh * 0.22, 3)
        break
      case 'pegboard':
        fillRound(ctx, left, top, dw, dh, 6)
        ctx.fillStyle = 'rgba(0,0,0,0.18)'
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 6; c++) {
            ctx.beginPath()
            ctx.arc(left + dw * 0.16 + c * dw * 0.14, top + dh * 0.18 + r * dh * 0.15, dw * 0.025, 0, Math.PI * 2)
            ctx.fill()
          }
        }
        break
      case 'panel':
        for (let i = 0; i < 3; i++) {
          const px = left + (i % 2) * dw * 0.38
          const py = top + Math.floor(i / 2) * dh * 0.4
          ctx.beginPath()
          for (let a = 0; a < 6; a++) {
            const ang = (Math.PI / 3) * a - Math.PI / 6
            const hx = px + dw * 0.28 + Math.cos(ang) * dw * 0.22
            const hy = py + dh * 0.28 + Math.sin(ang) * dh * 0.22
            if (a === 0) ctx.moveTo(hx, hy)
            else ctx.lineTo(hx, hy)
          }
          ctx.closePath()
          ctx.fill()
        }
        break
      case 'soundbar':
        fillRound(ctx, left, top + dh * 0.55, dw, dh * 0.22, 10)
        break
      case 'speaker-single':
        fillRound(ctx, left + dw * 0.2, top, dw * 0.6, dh, 10)
        ctx.fillStyle = '#111'
        ctx.beginPath()
        ctx.arc(cx, by - dh * 0.45, dw * 0.18, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'stream-deck':
        fillRound(ctx, left, top + dh * 0.2, dw, dh * 0.6, 8)
        ctx.fillStyle = '#3b82f6'
        for (let i = 0; i < 6; i++) {
          fillRound(ctx, left + dw * 0.1 + (i % 3) * dw * 0.28, top + dh * 0.32 + Math.floor(i / 3) * dh * 0.22, dw * 0.2, dh * 0.16, 3)
        }
        break
      case 'laptop-stand':
        ctx.beginPath()
        ctx.moveTo(left, by)
        ctx.lineTo(left + dw * 0.2, top + dh * 0.35)
        ctx.lineTo(left + dw * 0.9, top + dh * 0.2)
        ctx.lineTo(left + dw, by - dh * 0.1)
        ctx.closePath()
        ctx.fill()
        break
      case 'succulent':
        ctx.beginPath()
        ctx.ellipse(cx, by - dh * 0.15, dw * 0.28, dh * 0.12, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#4ade80'
        for (let i = 0; i < 5; i++) {
          ctx.beginPath()
          ctx.ellipse(cx + (i - 2) * dw * 0.08, by - dh * 0.4, dw * 0.07, dh * 0.22, (i - 2) * 0.25, 0, 0, Math.PI * 2)
          ctx.fill()
        }
        break
      case 'converter':
        fillRound(ctx, left, top + dh * 0.35, dw, dh * 0.18, 6)
        fillRound(ctx, left + dw * 0.08, top + dh * 0.08, dw * 0.84, dh * 0.28, 6)
        break
      case 'cushion':
        fillRound(ctx, left, top + dh * 0.25, dw, dh * 0.5, 20)
        break
      case 'doc-cam':
        fillRound(ctx, left + dw * 0.3, top + dh * 0.55, dw * 0.4, dh * 0.12, 4)
        ctx.lineWidth = Math.max(3, dw * 0.06)
        ctx.beginPath()
        ctx.moveTo(cx, by - dh * 0.35)
        ctx.lineTo(cx, top + dh * 0.1)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(cx, top + dh * 0.12, dw * 0.12, 0, Math.PI * 2)
        ctx.fill()
        break
      case 'power-strip':
      case 'cable-sleeve':
        fillRound(ctx, left, top + dh * 0.4, dw, dh * 0.22, 8)
        break
      default:
        fillRound(ctx, left + dw * 0.2, top + dh * 0.2, dw * 0.6, dh * 0.7, 8)
    }
    ctx.restore()
  }
}

async function drawProductPhoto(ctx, w, h, product, spot) {
  if (!product.image || spot?.skipPhoto || spot?.mode === 'glow' || spot?.mode === 'mat' || spot?.mode === 'none') return

  const img = await loadImage(product.image)
  const cutout = createCutout(img)
  const spots = spot.positions || [spot]

  for (const s of spots) {
    const drawW = w * s.width
    const aspect = cutout.height / cutout.width
    const drawH = s.height ? h * s.height : drawW * aspect
    const x = w * s.x - drawW / 2
    let y = h * s.y - drawH / 2
    if (s.align === 'bottom') y = h * s.y - drawH
    if (s.align === 'top') y = h * s.y

    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.38)'
    ctx.shadowBlur = Math.max(6, w * 0.01)
    ctx.shadowOffsetY = Math.max(3, h * 0.006)
    ctx.globalAlpha = s.opacity ?? 0.94

    const scale = Math.min(drawW / cutout.width, drawH / cutout.height)
    const sw = cutout.width * scale
    const sh = cutout.height * scale
    ctx.drawImage(cutout, x + (drawW - sw) / 2, y + (drawH - sh) / 2, sw, sh)
    ctx.restore()
  }
}

export async function renderPreview(canvas, imageSrc, activeProducts, stylePresetId) {
  const img = await loadImage(imageSrc)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const maxEdge = 1600
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height))
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  if (stylePresetId) {
    const preset = STYLE_PRESETS.find((p) => p.id === stylePresetId)
    if (preset) applyStyleFilter(ctx, canvas.width, canvas.height, preset.filter)
  }

  if (!activeProducts.length) {
    return canvas.toDataURL('image/jpeg', 0.9)
  }

  let scene = sceneCache.get(`${SCENE_VERSION}:${imageSrc}`)
  if (!scene) {
    scene = estimateScene(img)
    sceneCache.set(`${SCENE_VERSION}:${imageSrc}`, scene)
  }

  const sorted = [...activeProducts].sort(
    (a, b) => (a.placement?.layer ?? 5) - (b.placement?.layer ?? 5)
  )

  for (const product of sorted) {
    const spot = resolvePlacement(product, scene)
    const type = product.overlay?.type

    if (type === 'desk-mat' || spot.mode === 'mat') {
      if (scene.kind !== 'closeup') drawMat(ctx, canvas.width, canvas.height, scene)
      continue
    }
    if (type === 'glow' || spot.mode === 'glow') {
      if (scene.kind !== 'closeup') {
        drawGlow(ctx, canvas.width, canvas.height, scene, product.overlay?.color || '#7c6cff')
      }
      continue
    }
    if (type === 'lamp' || type === 'ambient') {
      drawLampLight(ctx, canvas.width, canvas.height, scene, product.overlay?.color || '#fff5e0')
      if (type === 'ambient') continue
    }
    if (type === 'ring-light') {
      drawRingLight(ctx, canvas.width, canvas.height, scene)
      continue
    }
    if (type === 'screen-filter') {
      ctx.save()
      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 0.12
      ctx.fillStyle = product.overlay?.color || '#fde68a'
      ctx.fillRect(
        canvas.width * (scene.subject.cx - 0.22),
        canvas.height * scene.subject.top,
        canvas.width * 0.44,
        canvas.height * (scene.surface.y0 - scene.subject.top)
      )
      ctx.restore()
      continue
    }

    if (product.image) {
      await drawProductPhoto(ctx, canvas.width, canvas.height, product, spot)
    } else {
      drawSilhouette(ctx, canvas.width, canvas.height, product, spot)
    }
  }

  return canvas.toDataURL('image/jpeg', 0.9)
}

export function getStylePreset(id) {
  return STYLE_PRESETS.find((p) => p.id === id)
}
