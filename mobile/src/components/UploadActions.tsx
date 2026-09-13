import { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { colors, radius, spacing } from '../theme'

export interface PickedImage {
  uri: string
  base64: string
  mimeType: string
  width: number
  height: number
  fileName: string
}

interface UploadActionsProps {
  onImagePicked: (image: PickedImage) => void
  isLoading?: boolean
}

async function requestPermissions(kind: 'camera' | 'library') {
  if (kind === 'camera') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    return status === 'granted'
  }
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
  return status === 'granted'
}

export default function UploadActions({ onImagePicked, isLoading }: UploadActionsProps) {
  const [busy, setBusy] = useState(false)

  const handlePick = async (source: 'camera' | 'library') => {
    if (isLoading || busy) return

    const granted = await requestPermissions(source)
    if (!granted) {
      Alert.alert(
        'Permission needed',
        source === 'camera'
          ? 'Allow camera access to photograph your desk.'
          : 'Allow photo library access to pick a desk photo.'
      )
      return
    }

    setBusy(true)
    try {
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 0.85,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.85,
              base64: true,
            })

      if (result.canceled || !result.assets[0]) return

      const asset = result.assets[0]
      if (!asset.base64) {
        Alert.alert('Error', 'Could not read image data. Try another photo.')
        return
      }

      const mimeType = asset.mimeType || 'image/jpeg'
      onImagePicked({
        uri: asset.uri,
        base64: `data:${mimeType};base64,${asset.base64}`,
        mimeType,
        width: asset.width,
        height: asset.height,
        fileName: asset.fileName || `desk-${Date.now()}.jpg`,
      })
    } finally {
      setBusy(false)
    }
  }

  const disabled = isLoading || busy

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed, disabled && styles.disabled]}
        onPress={() => handlePick('camera')}
        disabled={disabled}
      >
        {busy ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.primaryEmoji}>📸</Text>
            <Text style={styles.primaryText}>Take Photo</Text>
          </>
        )}
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed, disabled && styles.disabled]}
        onPress={() => handlePick('library')}
        disabled={disabled}
      >
        <Text style={styles.secondaryEmoji}>🖼️</Text>
        <Text style={styles.secondaryText}>Choose from Gallery</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    paddingVertical: 18,
    borderRadius: radius.xl,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceOverlay,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 18,
    borderRadius: radius.xl,
  },
  primaryEmoji: { fontSize: 20 },
  secondaryEmoji: { fontSize: 20 },
  primaryText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  secondaryText: { color: colors.text, fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
})
