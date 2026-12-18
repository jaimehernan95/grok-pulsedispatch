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

## Postal / geo accuracy

Region labels, suggested demographics, map pins, and approximate distance use a **static FSA table** in `lib/postal-geo.ts` (Toronto/GTA + selected Ontario FSAs, with first-letter Canada-wide fallbacks). No Google API key is required.

- **M9V** (e.g. `M9V 4H3`) resolves to **Etobicoke (Rexdale), Toronto & GTA** as an **urban** area with suggested demographic **Newcomers & Low-Income** — never “Seniors & Rural Families.”
- When the postal FSA changes in the intake form, the UI suggests a matching demographic. Agent copy also aligns rural-flavored demographics away from urban FSAs.
- The overview map embeds **OpenStreetMap** (Leaflet-compatible embed) and shows approximate km from the default Toronto mobile-unit base or the most recent scheduled hub.

### Optional later: Google Geocoding / Maps

If FSA table coverage is insufficient, you can add Google Geocoding + Maps as an upgrade:

1. Create a Google Cloud project and enable **Geocoding API** / **Maps JavaScript API**.
2. Put the key in Render (or `.env.local`) as something like `GOOGLE_MAPS_API_KEY` — **never commit real keys**.
3. Call Geocoding server-side only; keep the static FSA table as the default zero-key path.

Scoring math and `/api/dispatch` request/response shapes are unchanged.

## UI system

See [`UI_SYSTEM.md`](./UI_SYSTEM.md) for palette, navbar, Share modal, and section switcher rules.
