import { renderPreview } from './previewRenderer'

export async function buildCompositePreview(imageSrc, activeProducts, stylePreset) {
  try {
    const canvas = document.createElement('canvas')
    return await renderPreview(canvas, imageSrc, activeProducts, stylePreset)
  } catch (err) {
    console.error('Composite preview failed:', err)
    return imageSrc
  }
}
