import { useCallback, useState } from 'react'
import HomeScreen from './src/screens/HomeScreen'
import ResultsScreen from './src/screens/ResultsScreen'
import type { PickedImage } from './src/components/UploadActions'
import type { SetupAnalysis } from './src/types'
import {
  analyzeSetupImage,
  createFallbackAnalysis,
} from './src/api/client'
import { generateSuggestions } from './src/utils/suggestions'

export default function App() {
  const [image, setImage] = useState<PickedImage | null>(null)
  const [analysis, setAnalysis] = useState<SetupAnalysis | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const runAnalysis = useCallback(async (picked: PickedImage) => {
    setIsAnalyzing(true)
    setAnalysis(null)

    try {
      const result = await analyzeSetupImage(picked.base64, picked.mimeType, {
        width: picked.width,
        height: picked.height,
      })
      setAnalysis(result)

      const suggestions = generateSuggestions(result, { budgetMax: Infinity, stylePreset: null })
      if (suggestions.suggestions.length >= 2) {
        // Pre-select top picks handled in ResultsScreen via initial state if needed
      }
    } catch (err) {
      console.warn('Analysis failed, using offline fallback:', err)
      setAnalysis(createFallbackAnalysis())
    } finally {
      setIsAnalyzing(false)
    }
  }, [])

  const handleImagePicked = useCallback(
    (picked: PickedImage) => {
      setImage(picked)
      runAnalysis(picked)
    },
    [runAnalysis]
  )

  const handleBack = useCallback(() => {
    setImage(null)
    setAnalysis(null)
    setIsAnalyzing(false)
  }, [])

  if (image) {
    return (
      <ResultsScreen
        image={image}
        analysis={analysis}
        isAnalyzing={isAnalyzing}
        onBack={handleBack}
      />
    )
  }

  return <HomeScreen onImagePicked={handleImagePicked} isAnalyzing={isAnalyzing} />
}
