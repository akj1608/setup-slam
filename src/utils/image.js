export function compressImage(dataUrl, { maxSize = 1280, quality = 0.9 } = {}) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(2, Math.round((img.width * scale) / 2) * 2)
      canvas.height = Math.max(2, Math.round((img.height * scale) / 2) * 2)
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = () => reject(new Error('Could not read that file'))
    reader.readAsDataURL(file)
  })
}

export function getMimeType(dataUrl) {
  const match = dataUrl?.match(/^data:(image\/[\w.+-]+);/)
  return match ? match[1] : 'image/jpeg'
}
