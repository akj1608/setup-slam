# Setup Slam

Photograph your desk. Get a score, a roast, and a live mockup of upgrades — before you buy.

## Features

- **Landing** — Drop zone plus 11 demo desks (close-up, night, dual-monitor, office)
- **Photo or camera** — No account
- **Score** — Lighting, organization, aesthetics, balance
- **Roast** — Short, screenshot-ready, desk-only
- **Live mockup** — Split view of 50+ upgrades on *your* photo
- **Style presets** — Minimal, cozy, gaming, professional, creative, streaming, library, dark cave
- **Ask why** — Plain-English answers
- **Shop links** — Copy or open the list when it looks right

## Quick Start

```bash
npm install

# Set up free AI (pick one):
cp .env.example .env
# Add GROQ_API_KEY or GEMINI_API_KEY — see "AI Setup" below

npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## AI Setup (Free)

The chat uses a free AI API via a local backend proxy (keeps your key secure).

### Option 1: Groq (recommended — fast & free)

1. Get a free key at [console.groq.com/keys](https://console.groq.com/keys)
2. Add to `.env`:
   ```
   GROQ_API_KEY=gsk_your_key_here
   ```

### Option 2: Google Gemini (free)

1. Get a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Add to `.env`:
   ```
   GEMINI_API_KEY=your_key_here
   ```

Restart `npm run dev` after adding your key. Without a key, chat falls back to offline rule-based answers.

## Sign-in (leaderboard)

Voting and posting a desk use Google, GitHub, or X — not passwords. After the first sign-in, the person picks a public username.

1. Create OAuth apps:
   - Google Cloud → OAuth client (Web) → authorized redirect `{PUBLIC_URL}/api/auth/google/callback`
   - GitHub → Developer settings → OAuth App → `{PUBLIC_URL}/api/auth/github/callback`
   - X Developer Portal → OAuth 2.0 → `{PUBLIC_URL}/api/auth/x/callback` with PKCE
2. Copy client id and secret into `.env` (see `.env.example`).
3. Set `PUBLIC_URL` to the origin people actually use (in local dev: `http://localhost:5173`).

In production set `NODE_ENV=production` so the session cookie is `Secure`.

## Production

One Node process serves the built React app and `/api`.

```bash
npm ci
npm run build
NODE_ENV=production PUBLIC_URL=https://your-domain.example node server/index.js
```

On Render, `render.yaml` runs that build and start. Set `PUBLIC_URL` to the live origin, plus the same OAuth client ids/secrets as local — then add production callback URLs in Google, GitHub, and X:

- `{PUBLIC_URL}/api/auth/google/callback`
- `{PUBLIC_URL}/api/auth/github/callback`
- `{PUBLIC_URL}/api/auth/x/callback`

Also add `{PUBLIC_URL}` as a Google JavaScript origin.

## Keploy (API record / replay)

On macOS, start Docker Desktop **or** Colima, install the [Keploy CLI](https://keploy.io/docs/concepts/installation/), then:

```bash
npm run keploy:record
```

`npm test` hits the same public API without Docker. Record/replay needs a Docker engine (scripts auto-set `DOCKER_HOST` for Colima).

Call the API **from inside the app container** while it records (host `localhost:3001` is Keploy’s proxy and can 404 some routes):

```bash
docker exec setup-slam node -e "fetch('http://127.0.0.1:3001/api/health').then(r=>r.text()).then(console.log)"
docker exec setup-slam node -e "fetch('http://127.0.0.1:3001/api/auth/providers').then(r=>r.text()).then(console.log)"
```

Stop recording with Ctrl+C. Replay:

```bash
npm run keploy:test
```

OAuth callback routes are filtered out of recording. Cases land in `keploy/`.

## Build

```bash
npm run build
npm start
```

## How It Works

1. Upload a desk setup photo
2. The app analyzes brightness, color, clutter, and composition client-side
3. Smart rules engine generates personalized product suggestions
4. Toggle products or apply style presets to preview changes on your photo
5. Use the before/after slider to compare and download your preview

## Tech Stack

- React 19 + Vite (web)
- **Expo / React Native** (iOS & Android — see [`mobile/README.md`](mobile/README.md))
- Tailwind CSS v4
- Canvas API for image analysis and preview rendering
