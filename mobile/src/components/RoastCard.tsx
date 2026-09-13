import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native'
import { colors, spacing, radius } from '../theme'
import { fetchRoast, pickOfflineRoast } from '../api/client'
import { formatBoldText } from '../utils/scores'
import type { SetupAnalysis, Product, SuggestionResult } from '../types'

interface RoastCardProps {
  analysis: SetupAnalysis
  suggestions?: Product[]
  suggestionData?: SuggestionResult | null
}

export default function RoastCard({ analysis, suggestions, suggestionData }: RoastCardProps) {
  const [roast, setRoast] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const loadRoast = async () => {
    setLoading(true)
    try {
      const context = { analysis, suggestions, suggestionData }
      const result = await fetchRoast(context)
      setRoast(result)
    } catch {
      setRoast(pickOfflineRoast(analysis))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRoast()
  }, [analysis])

  const paragraphs = (roast || '').split('\n\n').filter(Boolean)

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.emoji}>🔥</Text>
        <View style={styles.headerText}>
          <Text style={styles.title}>The Roast</Text>
          <Text style={styles.subtitle}>Screenshot-worthy honesty</Text>
        </View>
        <Pressable onPress={loadRoast} style={styles.refreshBtn}>
          <Text style={styles.refreshText}>↻</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.roast} />
          <Text style={styles.loadingText}>Preparing your roast...</Text>
        </View>
      ) : (
        <View style={styles.body}>
          {paragraphs.map((para, i) => (
            <Text key={i} style={[styles.paragraph, i === 0 && styles.lead]}>
              {formatBoldText(para).map((part, j) => (
                <Text key={j} style={part.bold ? styles.bold : undefined}>
                  {part.text}
                </Text>
              ))}
            </Text>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.roast + '44',
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  emoji: { fontSize: 28 },
  headerText: { flex: 1 },
  title: { color: colors.roast, fontSize: 18, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 12 },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceOverlay,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  refreshText: { color: colors.textMuted, fontSize: 18 },
  loading: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm },
  loadingText: { color: colors.textMuted, fontSize: 14 },
  body: { gap: spacing.md },
  paragraph: { color: colors.text, fontSize: 15, lineHeight: 23 },
  lead: { fontSize: 16, fontWeight: '600', color: colors.roast },
  bold: { color: '#fdba74', fontWeight: '700' },
})
