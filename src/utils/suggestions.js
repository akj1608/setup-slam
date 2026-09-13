import { PRODUCTS, STYLE_PRESETS } from '../data/products'

export function generateSuggestions(analysis, options = {}) {
  const { budgetMax = Infinity, stylePreset = null } = options
  const tags = analysis?.tags || []
  const scores = analysis?.scores || {}
  const metrics = analysis?.metrics || {}

  const suggestions = []
  const seen = new Set()

  function addProduct(productId, reason, priority) {
    if (seen.has(productId)) return
    const product = PRODUCTS.find((p) => p.id === productId)
    if (!product || product.price > budgetMax) return
    seen.add(productId)
    suggestions.push({ ...product, reason, priority })
  }

  if (tags.includes('dark')) {
    addProduct('led-strip', 'Bias light behind the screen takes the edge off night sessions.', 10)
    addProduct('desk-lamp', 'A task lamp fills the shadows your monitor can’t.', 9)
    addProduct('ring-light', 'Even light for calls — skip it if you never turn the camera on.', 7)
  }

  if (tags.includes('cluttered')) {
    addProduct('cable-tray', 'The fastest way to make a desk look expensive: hide the cables.', 10)
    addProduct('cable-clips', 'One clip per charger. Your future self will notice.', 8)
    addProduct('drawer-unit', 'If it’s not used daily, it shouldn’t live on the surface.', 7)
    addProduct('headphone-stand', 'Headphones off the desk = instant square footage.', 6)
    addProduct('pen-holder', 'Pens in one place. That’s the whole pitch.', 5)
  }

  if (scores.organization < 60) {
    addProduct('monitor-arm', 'Lifting the screen frees the desk and usually fixes your neck.', 8)
    addProduct('monitor-riser', 'Eye-level on a budget, with a shelf for the clutter.', 7)
  }

  if (metrics.saturation < 25 || tags.includes('minimal')) {
    addProduct('desk-mat', 'One surface under keyboard and mouse. Looks finished, costs little.', 8)
    addProduct('plant', 'One living thing beats three more gadgets.', 7)
  }

  if (tags.includes('cozy') || tags.includes('cool-toned')) {
    addProduct('plant', 'Green pulls a cool desk back toward human.', 6)
    addProduct('desk-lamp', 'Warm light is the difference between “office” and “place I like.”', 6)
  }

  if (tags.includes('wide-setup')) {
    addProduct('monitor-arm', 'Wide desks need the screens on arms, not on piles of books.', 7)
    addProduct('speaker', 'Fill the width with sound so the space doesn’t feel empty.', 5)
  }

  if (scores.lighting >= 60 && scores.organization >= 60) {
    addProduct('webcam', 'The desk is already camera-ready. The built-in cam probably isn’t.', 6)
    addProduct('speaker', 'Better than laptop speakers for music and meetings.', 5)
  }

  if (scores.overall < 50) {
    addProduct('desk-mat', 'Highest visual return under $40.', 9)
    addProduct('led-strip', 'Mood and less eye strain for the price of lunch.', 8)
  }

  addProduct('foot-rest', 'Cheap insurance for your back on long days. You won’t see it in a close-up shot.', 4)
  addProduct('wrist-rest', 'If you type for hours, this is cheaper than a physio visit.', 3)
  addProduct('mug', 'A finished desk has a mug. Science is silent; photos are not.', 2)

  if (tags.includes('dark')) {
    addProduct('monitor-lightbar', 'Lights the desk, not the screen — less glare than a ring light.', 8)
    addProduct('task-lamp-warm', 'Warm task light if the architect lamp feels too office.', 6)
    addProduct('smart-bulb', 'Cheapest mood change if a lamp already exists.', 5)
  }

  if (tags.includes('cluttered')) {
    addProduct('charging-dock', 'Three bricks become one stand.', 7)
    addProduct('usb-hub', 'One cable to the laptop. Everything else stays put.', 6)
    addProduct('cable-sleeve', 'The back of the desk is still part of the photo.', 5)
    addProduct('document-tray', 'Paper needs a lane or it colonizes the keyboard.', 5)
    addProduct('wall-shelf', 'If the surface is full, go vertical.', 6)
  }

  if (scores.aesthetics < 55) {
    addProduct('succulent', 'Three tiny plants if a pothos feels like a commitment.', 6)
    addProduct('desk-clock', 'An analog clock reads as “someone lives here.”', 5)
    addProduct('art-print', 'Empty wall behind the monitor is wasted square footage.', 5)
    addProduct('candle', 'Warmth you can see even when it’s unlit.', 4)
  }

  if (tags.includes('streaming') || tags.includes('remote-work') || scores.lighting >= 55) {
    addProduct('boom-mic', 'A boom arm is the difference between “call” and “content.”', 6)
    addProduct('stream-deck', 'Mute and scenes without hunting the keyboard.', 5)
    addProduct('acoustic-panel', 'Kills echo and makes the wall look intentional.', 4)
  }

  if (tags.includes('laptop') || metrics.subjectScale < 0.4) {
    addProduct('laptop-stand', 'Laptop at eye height. Keyboard on the desk.', 8)
    addProduct('mechanical-keyboard', 'If the laptop keyboard is the whole setup, this is the first real tool.', 6)
  }

  if (scores.balance < 55) {
    addProduct('humidifier', 'Dry air is why your eyes quit at 4pm.', 4)
    addProduct('notebook', 'A capture surface that doesn’t ping you.', 3)
  }

  if (stylePreset) {
    const preset = STYLE_PRESETS.find((p) => p.id === stylePreset)
    if (preset) {
      preset.suggestedProducts.forEach((id, i) => {
        addProduct(id, `Recommended for the ${preset.name} style preset.`, 8 - i * 0.5)
      })
    }
  }

  suggestions.sort((a, b) => b.priority - a.priority)

  const picked = suggestions.slice(0, 16)
  const totalCost = picked.reduce((sum, s) => sum + s.price, 0)
  const overall = Number.isFinite(scores.overall) ? scores.overall : 50
  const projectedScore = Math.min(
    100,
    overall + Math.min(25, picked.length * 2)
  )

  return {
    suggestions: picked,
    totalCost,
    projectedScore,
    improvement: projectedScore - overall,
  }
}

export function filterProductsByBudget(products, tier) {
  if (tier === 'budget') return products.filter((p) => p.price < 50)
  if (tier === 'mid') return products.filter((p) => p.price >= 50 && p.price <= 100)
  if (tier === 'premium') return products.filter((p) => p.price > 100)
  return products
}

export function filterProductsByCategory(products, category) {
  if (!category || category === 'all') return products
  return products.filter((p) => p.category === category)
}

const SURFACE_WASH = new Set([
  'led-strip',
  'desk-mat',
  'wood-desk-mat',
  'cable-tray',
  'cable-sleeve',
  'foot-rest',
  'ring-light',
  'drawer-unit',
  'sit-stand-converter',
  'lumbar-support',
  'pegboard',
  'wall-shelf',
  'art-print',
  'acoustic-panel',
  'floor-lamp',
  'key-light',
  'power-strip-clamp',
  'blue-light-clip',
  'smart-bulb',
])

export function pickStarterOverlays(suggestions = []) {
  const objects = suggestions.filter((item) => !SURFACE_WASH.has(item.id))
  const pool = objects.length ? objects : suggestions
  return pool.slice(0, 1)
}
