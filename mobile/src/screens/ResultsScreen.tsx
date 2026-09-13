import { useMemo, useState } from 'react'
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import AnalysisCard from '../components/AnalysisCard'
import RoastCard from '../components/RoastCard'
import SuggestionList from '../components/SuggestionList'
import { generateSuggestions } from '../utils/suggestions'
import { colors, spacing, radius } from '../theme'
import type { PickedImage } from '../components/UploadActions'
import type { Product, SetupAnalysis, SuggestionResult } from '../types'

interface ResultsScreenProps {
  image: PickedImage
  analysis: SetupAnalysis | null
  isAnalyzing: boolean
  onBack: () => void
}

export default function ResultsScreen({ image, analysis, isAnalyzing, onBack }: ResultsScreenProps) {
  const [activeProducts, setActiveProducts] = useState<Product[]>([])

  const suggestionData: SuggestionResult | null = useMemo(() => {
    if (!analysis) return null
    return generateSuggestions(analysis, { budgetMax: Infinity, stylePreset: null })
  }, [analysis])

  const activeIds = useMemo(() => new Set(activeProducts.map((p) => p.id)), [activeProducts])

  const handleToggle = (product: Product) => {
    setActiveProducts((prev) => {
      const exists = prev.find((p) => p.id === product.id)
      if (exists) return prev.filter((p) => p.id !== product.id)
      return [...prev, product]
    })
  }

  const handleApplyAll = () => {
    if (suggestionData?.suggestions) {
      setActiveProducts(suggestionData.suggestions)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <View style={styles.topMeta}>
          <Text style={styles.topTitle}>Your Setup</Text>
          <Text style={styles.fileName} numberOfLines={1}>{image.fileName}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Image source={{ uri: image.uri }} style={styles.photo} resizeMode="cover" />

        {isAnalyzing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.loadingText}>Analyzing your setup...</Text>
          </View>
        ) : analysis ? (
          <>
            <RoastCard
              analysis={analysis}
              suggestions={suggestionData?.suggestions}
              suggestionData={suggestionData}
            />
            <AnalysisCard analysis={analysis} />

            {suggestionData && suggestionData.suggestions.length > 0 ? (
              <View style={styles.suggestionsSection}>
                <View style={styles.suggestionsHeader}>
                  <Text style={styles.sectionTitle}>Upgrade Picks</Text>
                  <Pressable style={styles.applyAllBtn} onPress={handleApplyAll}>
                    <Text style={styles.applyAllText}>Apply All</Text>
                  </Pressable>
                </View>
                <SuggestionList
                  suggestions={suggestionData.suggestions}
                  activeIds={activeIds}
                  onToggle={handleToggle}
                  totalCost={suggestionData.totalCost}
                  improvement={suggestionData.improvement}
                />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceOverlay,
  },
  backText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  topMeta: { flex: 1 },
  topTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  fileName: { color: colors.textDim, fontSize: 12 },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl * 2 },
  photo: {
    width: '100%',
    height: 240,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingBox: { alignItems: 'center', paddingVertical: spacing.xl * 2, gap: spacing.md },
  loadingText: { color: colors.textMuted, fontSize: 15 },
  suggestionsSection: { gap: spacing.md },
  suggestionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  applyAllBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  applyAllText: { color: colors.white, fontSize: 13, fontWeight: '700' },
})
