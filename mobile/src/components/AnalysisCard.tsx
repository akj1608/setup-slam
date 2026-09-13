import { View, Text, StyleSheet } from 'react-native'
import { colors, spacing, radius } from '../theme'
import { getScoreColor, getScoreLabel } from '../utils/scores'
import type { SetupAnalysis } from '../types'

function ScoreRing({ score, label, size = 72 }: { score: number; label: string; size?: number }) {
  const color = getScoreColor(score)

  return (
    <View style={styles.ringWrap}>
      <View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: color,
          },
        ]}
      >
        <Text style={[styles.ringScore, { color, fontSize: size * 0.22 }]}>{score}</Text>
      </View>
      <Text style={styles.ringLabel}>{label}</Text>
    </View>
  )
}

interface AnalysisCardProps {
  analysis: SetupAnalysis
}

export default function AnalysisCard({ analysis }: AnalysisCardProps) {
  const { scores, summary, vibe, detectedItems, insights, tags } = analysis

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Setup Analysis</Text>
            {vibe ? (
              <View style={styles.vibeBadge}>
                <Text style={styles.vibeText}>{vibe}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.subtitle}>
            Overall:{' '}
            <Text style={{ color: getScoreColor(scores.overall), fontWeight: '600' }}>
              {getScoreLabel(scores.overall)}
            </Text>
          </Text>
        </View>
        <ScoreRing score={scores.overall} label="Overall" size={76} />
      </View>

      {summary ? <Text style={styles.summary}>{summary}</Text> : null}

      <View style={styles.scoreGrid}>
        <ScoreRing score={scores.lighting} label="Lighting" size={64} />
        <ScoreRing score={scores.organization} label="Org" size={64} />
        <ScoreRing score={scores.aesthetics} label="Aesthetic" size={64} />
        <ScoreRing score={scores.balance} label="Balance" size={64} />
      </View>

      {detectedItems && detectedItems.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>On Your Desk</Text>
          <View style={styles.chipRow}>
            {detectedItems.map((item) => (
              <View key={item} style={styles.chip}>
                <Text style={styles.chipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {tags && tags.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tags</Text>
          <View style={styles.chipRow}>
            {tags.map((tag) => (
              <View key={tag} style={[styles.chip, styles.tagChip]}>
                <Text style={styles.chipText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {insights && insights.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Insights</Text>
          {insights.map((insight, i) => (
            <Text key={i} style={styles.insight}>
              • {insight}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerText: { flex: 1, paddingRight: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  vibeBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  vibeText: { color: colors.accent, fontSize: 11, textTransform: 'capitalize' },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  summary: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
    backgroundColor: colors.surfaceOverlay,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scoreGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  ringWrap: { alignItems: 'center', gap: 4 },
  ring: {
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceOverlay,
  },
  ringScore: { fontWeight: '800' },
  ringLabel: { color: colors.textMuted, fontSize: 11 },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    backgroundColor: colors.surfaceOverlay,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  tagChip: { borderColor: colors.accent + '44' },
  chipText: { color: colors.text, fontSize: 12, textTransform: 'capitalize' },
  insight: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
})
