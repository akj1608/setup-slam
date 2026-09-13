# Setup Slam Mobile

Cross-platform iOS and Android app for [Setup Slam](../README.md) — snap your desk, get roasted, scored, and product recommendations.

Built with **Expo** (React Native).

## Features

- Native camera capture and photo library picker
- AI desk analysis, roast, and upgrade suggestions (via API server)
- Offline fallback when API is unreachable
- Dark UI matching the web app

## Prerequisites

- Node.js 18+
- [Expo Go](https://expo.dev/go) on your phone, **or** Xcode (iOS) / Android Studio (emulator)
- Setup Slam API server running (from project root)

## Quick Start

### 1. Start the API server (project root)

```bash
cd ..
cp .env.example .env   # add GROQ_API_KEY or GEMINI_API_KEY
npm install
npm run dev:server     # runs on http://localhost:3001
```

### 2. Configure API URL for your device

```bash
cd mobile
cp .env.example .env
```

| Environment | `EXPO_PUBLIC_API_URL` |
|-------------|------------------------|
| iOS Simulator | `http://localhost:3001` |
| Android Emulator | `http://10.0.2.2:3001` |
| Physical phone | `http://YOUR_LAN_IP:3001` (e.g. `http://192.168.1.42:3001`) |

Find your LAN IP: `ipconfig getifaddr en0` (macOS) or check network settings.

### 3. Run the app

```bash
npm install
npm start
```

Then press `i` for iOS simulator, `a` for Android emulator, or scan the QR code with Expo Go.

From project root you can also run:

```bash
npm run mobile        # start Expo dev server
npm run mobile:ios    # open iOS simulator
npm run mobile:android
```

## Building for stores

For production builds (App Store / Play Store), use [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform all
```

Update `EXPO_PUBLIC_API_URL` to your deployed API URL before building.

## Project structure

```
mobile/
  App.tsx                 # Root navigation (home ↔ results)
  src/
    api/client.ts         # API + offline fallbacks
    components/           # UI components
    data/                 # Products & showcase (shared with web)
    screens/              # Home & results screens
    utils/                # Suggestions engine, score helpers
```

## Permissions

- **Camera** — photograph your desk
- **Photo library** — pick an existing desk photo

Configured in `app.json` for both iOS and Android.
