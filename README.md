# PulseDispatch

Multi-agent mobile clinic dispatcher for underserved, after-hours, and affordable care. Built from the CareRoute Next.js + Tailwind + Supabase app; scoring and `/api/dispatch` shapes are preserved.

## Environment setup

1. Copy `.env.example` to `.env.local` for local development and fill in values.
2. Set the same variables in the Render dashboard for production.
3. Never commit `.env*` files (only `.env.example` with placeholders is tracked).

Env placeholders (names only):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `GEMINI_API_KEY`

Without Supabase configured, the API serves an expanded in-memory demo store and the UI badges **Demo store**.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run build
npm start
```

## UI system

See [`UI_SYSTEM.md`](./UI_SYSTEM.md) for palette, navbar, Share modal, and section switcher rules.
