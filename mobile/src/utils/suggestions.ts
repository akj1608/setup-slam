// @ts-nocheck
import { PRODUCTS, STYLE_PRESETS } from '../data/products'

export function generateSuggestions(analysis, options = {}) {
  const { budgetMax = Infinity, stylePreset = null } = options
  const { tags, scores, metrics } = analysis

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
    addProduct('led-strip', 'Your setup needs more ambient light — bias lighting makes a huge difference.', 10)
    addProduct('desk-lamp', 'Task lighting fills in shadows and reduces eye strain.', 9)
    addProduct('ring-light', 'Perfect for video calls if you work remotely.', 7)
  }

  if (tags.includes('cluttered')) {
    addProduct('cable-tray', 'Hide cables under the desk for an instant clean-up.', 10)
    addProduct('cable-clips', 'Keep charging cables tidy and accessible.', 8)
    addProduct('drawer-unit', 'Hidden storage gets clutter off your desk surface.', 7)
    addProduct('headphone-stand', 'Free up desk space by mounting headphones.', 6)
    addProduct('pen-holder', 'Corral loose stationery into one spot.', 5)
  }

  if (scores.organization < 60) {
    addProduct('monitor-arm', 'Lift monitors off the desk to reclaim surface area.', 8)
    addProduct('monitor-riser', 'Budget-friendly way to elevate your screen and add storage.', 7)
  }

  if (metrics.saturation < 25 || tags.includes('minimal')) {
    addProduct('desk-mat', 'A unified mat instantly makes any desk look more intentional.', 8)
    addProduct('plant', 'A single plant adds life and color to neutral setups.', 7)
  }

  if (tags.includes('cozy') || tags.includes('cool-toned')) {
    addProduct('plant', 'Greenery bridges warm and cool palettes beautifully.', 6)
    addProduct('desk-lamp', 'Warm task lighting creates an inviting workspace.', 6)
  }

  if (tags.includes('wide-setup')) {
    addProduct('monitor-arm', 'Wide desks benefit from adjustable monitor positioning.', 7)
    addProduct('speaker', 'Desktop speakers fill the space with quality audio.', 5)
  }

  if (scores.lighting >= 60 && scores.organization >= 60) {
    addProduct('webcam', 'Your clean, well-lit setup is ready for professional video calls.', 6)
    addProduct('speaker', 'Upgrade audio for music and meetings.', 5)
  }

  if (scores.overall < 50) {
    addProduct('desk-mat', 'High-impact visual upgrade for any desk.', 9)
    addProduct('led-strip', 'Affordable transformation for mood and ergonomics.', 8)
  }

  addProduct('foot-rest', 'Ergonomic support that complements any desk upgrade.', 4)

  if (stylePreset) {
    const preset = STYLE_PRESETS.find((p) => p.id === stylePreset)
    if (preset) {
      preset.suggestedProducts.forEach((id, i) => {
        addProduct(id, `Recommended for the ${preset.name} style preset.`, 8 - i * 0.5)
      })
    }
  }

  suggestions.sort((a, b) => b.priority - a.priority)

  const totalCost = suggestions.reduce((sum, s) => sum + s.price, 0)
  const projectedScore = Math.min(
    100,
    scores.overall + Math.min(25, suggestions.length * 3)
  )

  return {
    suggestions: suggestions.slice(0, 8),
    totalCost,
    projectedScore,
    improvement: projectedScore - scores.overall,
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
