import { View, Text, StyleSheet, Pressable, Linking } from 'react-native'
import { colors, spacing, radius } from '../theme'
import { CATEGORIES } from '../data/products'
import type { Product } from '../types'

interface SuggestionListProps {
  suggestions: Product[]
  activeIds: Set<string>
  onToggle: (product: Product) => void
  totalCost?: number
  improvement?: number
}

export default function SuggestionList({
  suggestions,
  activeIds,
  onToggle,
  totalCost,
  improvement,
}: SuggestionListProps) {
  return (
    <View style={styles.wrap}>
      {(totalCost !== undefined || improvement !== undefined) && (
        <View style={styles.statsRow}>
          {improvement !== undefined ? (
            <View style={styles.stat}>
              <Text style={styles.statValue}>+{improvement}</Text>
              <Text style={styles.statLabel}>projected pts</Text>
            </View>
          ) : null}
          {totalCost !== undefined ? (
            <View style={styles.stat}>
              <Text style={styles.statValue}>${totalCost}</Text>
              <Text style={styles.statLabel}>total picks</Text>
            </View>
          ) : null}
        </View>
      )}

      {suggestions.map((product) => {
        const active = activeIds.has(product.id)
        const cat = CATEGORIES[product.category as keyof typeof CATEGORIES]

        return (
          <View key={product.id} style={[styles.card, active && styles.cardActive]}>
            <View style={styles.cardTop}>
              <View style={styles.cardMeta}>
                <Text style={styles.catIcon}>{cat?.icon || '📦'}</Text>
                <View style={styles.cardText}>
                  <Text style={styles.name}>{product.name}</Text>
                  <Text style={styles.price}>${product.price} · {product.retailer}</Text>
                </View>
              </View>
              <Pressable
                style={[styles.toggle, active && styles.toggleActive]}
                onPress={() => onToggle(product)}
              >
                <Text style={[styles.toggleText, active && styles.toggleTextActive]}>
                  {active ? '✓' : '+'}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.desc}>{product.reason || product.description}</Text>
            <Pressable onPress={() => Linking.openURL(product.link)}>
              <Text style={styles.link}>View on {product.retailer} →</Text>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  stat: {
    flex: 1,
    backgroundColor: colors.surfaceOverlay,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statValue: { color: colors.accent, fontSize: 22, fontWeight: '800' },
  statLabel: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  card: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardMeta: { flexDirection: 'row', gap: spacing.sm, flex: 1 },
  catIcon: { fontSize: 22 },
  cardText: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  price: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  toggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceOverlay,
  },
  toggleActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  toggleText: { color: colors.textMuted, fontSize: 18, fontWeight: '700' },
  toggleTextActive: { color: colors.white },
  desc: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '600' },
})
