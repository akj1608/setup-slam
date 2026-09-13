import { analyzeSetupWithAI } from './analyze.js'
import { generatePreviewImage } from './generatePreview.js'

export async function createPreviewWithScores({
  image,
  mimeType,
  dimensions,
  products = [],
  stylePreset,
  compositeFallback,
}) {
  let previewImage = null
  let generationMethod = 'composite'

  if (products.length > 0) {
    try {
      const aiImage = await generatePreviewImage(image, mimeType, products, stylePreset)
      if (aiImage) {
        previewImage = aiImage
        generationMethod = 'ai-generated'
      }
    } catch (err) {
      console.error('AI image generation failed:', err.message)
    }
  }

  if (!previewImage && compositeFallback) {
    previewImage = compositeFallback
    generationMethod = 'composite'
  }

  if (!previewImage) {
    previewImage = image
    generationMethod = products.length > 0 ? 'composite' : 'original'
  }

  const imageToAnalyze = compositeFallback || previewImage

  let previewAnalysis = null
  try {
    previewAnalysis = await analyzeSetupWithAI(imageToAnalyze, mimeType, dimensions)
    previewAnalysis.generationMethod = generationMethod
  } catch (err) {
    console.error('Preview analysis failed:', err.message)
  }

  return {
    previewImage: compositeFallback || previewImage,
    previewAnalysis,
    generationMethod,
  }
}
