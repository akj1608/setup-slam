import Constants from 'expo-constants'
import { Platform } from 'react-native'

const envUrl = process.env.EXPO_PUBLIC_API_URL
const extraUrl = Constants.expoConfig?.extra?.apiUrl as string | undefined

/** Base URL for the Setup Slam API server (no trailing slash). */
export function getApiBaseUrl(): string {
  if (envUrl) return envUrl.replace(/\/$/, '')
  if (extraUrl) return extraUrl.replace(/\/$/, '')

  // Android emulator maps host localhost to 10.0.2.2
  if (__DEV__ && Platform.OS === 'android') {
    return 'http://10.0.2.2:3001'
  }

  return 'http://localhost:3001'
}
