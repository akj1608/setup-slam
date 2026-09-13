import { ScrollView, View, Text, StyleSheet, Image } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import UploadActions, { type PickedImage } from '../components/UploadActions'
import { HOW_IT_WORKS, SHOWCASE_SETUPS } from '../data/showcase'
import { colors, spacing, radius } from '../theme'

interface HomeScreenProps {
  onImagePicked: (image: PickedImage) => void
  isAnalyzing: boolean
}

export default function HomeScreen({ onImagePicked, isAnalyzing }: HomeScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.badge}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>Desk Setup · Roast · Upgrade</Text>
        </View>

        <Text style={styles.heroLine}>Your desk.</Text>
        <Text style={styles.heroAccent}>Judged. Upgraded. Slammed.</Text>

        <Text style={styles.subtitle}>
          Snap or upload your setup, get scored, roasted, and product picks to level up.
        </Text>

        <View style={styles.uploadSection}>
          <UploadActions onImagePicked={onImagePicked} isLoading={isAnalyzing} />
        </View>

        <Text style={styles.sectionTitle}>How it works</Text>
        <View style={styles.steps}>
          {HOW_IT_WORKS.map((step) => (
            <View key={step.step} style={styles.step}>
              <Text style={styles.stepIcon}>{step.icon}</Text>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Inspiration</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.showcaseScroll}>
          {SHOWCASE_SETUPS.map((setup) => (
            <View key={setup.id} style={styles.showcaseCard}>
              <Image source={{ uri: setup.image }} style={styles.showcaseImage} />
              <View style={styles.showcaseOverlay}>
                <Text style={styles.showcaseName}>{setup.name}</Text>
                <Text style={styles.showcaseScore}>{setup.score}/100</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <Text style={styles.footer}>Setup Slam — Upload. Get roasted. Upgrade your desk.</Text>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent + '33',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginBottom: spacing.lg,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  badgeText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  heroLine: {
    color: colors.white,
    fontSize: 40,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  heroAccent: {
    color: colors.accent,
    fontSize: 34,
    fontWeight: '800',
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  uploadSection: { marginBottom: spacing.xl },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  steps: { gap: spacing.md, marginBottom: spacing.xl },
  step: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  stepIcon: { fontSize: 28 },
  stepText: { flex: 1 },
  stepTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  stepDesc: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  showcaseScroll: { marginBottom: spacing.xl },
  showcaseCard: {
    width: 200,
    height: 140,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  showcaseImage: { width: '100%', height: '100%' },
  showcaseOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    padding: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  showcaseName: { color: colors.white, fontWeight: '700', fontSize: 14 },
  showcaseScore: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  footer: { color: colors.textDim, fontSize: 12, textAlign: 'center' },
})
