# Good Boy

Good Boy is a warm, demo-friendly dog training coach for live sit-stay practice, post-session review, and next-session improvement visuals.

## What It Does

- Runs a live practice session with a phone camera and LiveKit
- Streams structured coaching state from Overshoot
- Generates sparse live hints with Gemini
- Produces a post-session review with timestamped findings
- Creates personalized improvement visuals for the next rep

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

Create `.env.local` with the keys used by the app, including:

- `SQLITE_PATH`
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `OVERSHOOT_API_KEY`
- `GEMINI_API_KEY`
- `NEXT_PUBLIC_APP_URL`

## Scripts

```bash
npm run dev
npm run lint
npm run build
```

## Stack

- Next.js 16
- React 19
- Tailwind CSS 4
- LiveKit
- Overshoot
- Gemini
- SQLite

## Deploy

Point Vercel at this project directory and add the required environment variables.
