export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  }
}

export function formatProductShareText(products) {
  if (!products.length) return ''

  const lines = products.map((p) => {
    const link = p.link ? `\n   ${p.link}` : ''
    return `• ${p.name} — $${p.price}${link}`
  })

  return `My Setup Slam picks:\n\n${lines.join('\n\n')}\n\nRoasted and upgraded with Setup Slam`
}

export async function shareProducts(products) {
  const text = formatProductShareText(products)

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Setup Slam Product Picks',
        text,
      })
      return { method: 'share', success: true }
    } catch (err) {
      if (err.name === 'AbortError') return { method: 'share', success: false, cancelled: true }
    }
  }

  const copied = await copyToClipboard(text)
  return { method: 'clipboard', success: copied }
}

export async function shareProduct(product) {
  const text = `${product.name} — $${product.price}\n${product.description}\n\n${product.link || ''}`

  if (navigator.share && product.link) {
    try {
      await navigator.share({
        title: product.name,
        text: `${product.name} — $${product.price}`,
        url: product.link,
      })
      return { method: 'share', success: true }
    } catch (err) {
      if (err.name === 'AbortError') return { method: 'share', success: false, cancelled: true }
    }
  }

  const copied = await copyToClipboard(text)
  return { method: 'clipboard', success: copied }
}
