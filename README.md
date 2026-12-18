# PulseDispatch

Multi-agent **mobile clinic dispatcher** for underserved, after-hours, and affordable care. Judges: load a postal scenario → watch three agents triage → open a community poster → confirm the ER safety gate → approve outreach only with a human click.

**Live demo:** [https://grok-pulsedispatch.onrender.com](https://grok-pulsedispatch.onrender.com)  
**GitHub:** [https://github.com/jaimehernan95/grok-pulsedispatch](https://github.com/jaimehernan95/grok-pulsedispatch)

Built as a Next.js app (CareRoute scoring + `/api/dispatch` shapes preserved). Demo works without cloud credentials via an in-memory **Demo store**.

![Judge demo path](./docs/demo-judge-path.gif)

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js (App Router) + React + TypeScript |
| UI | Tailwind CSS 4, Lucide icons |
| Data | Supabase when configured; otherwise expanded in-memory demo seed |
| Agents | Gemini (`GEMINI_API_KEY`) when set; deterministic fallbacks otherwise |
| Geo / map | Static FSA table (`lib/postal-geo.ts`) + OpenStreetMap embed — no Maps API key required |

## Environment variables

Copy `.env.example` → `.env.local` (local) or set the same names in the **Render** dashboard. **Never commit real values.**

| Name | Where used | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server | Leave empty for Demo store |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser + server | Prefer this name; `NEXT_PUBLIC_SUPABASE_ANON_KEY` still works |
| `GEMINI_API_KEY` | Server only | Optional; agents fall back without it |

Optional later (not required): `GOOGLE_MAPS_API_KEY` for Geocoding/Maps upgrades. The app ships on the static FSA + OSM path.

Without Supabase, APIs use the demo seed and the UI badges **Demo store**.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production check:

```bash
npm run build
npm start
```

## Deploy on Render

1. Connect this repo; use a Node web service with `npm install` / `npm run build` / `npm start` (or Render’s Next preset).
2. Set the env vars above in the Render dashboard (placeholders only in git).
3. Redeploy after env changes. Demo store still works if Supabase is unset.

## Judge demo path (~2 minutes)

Prefer the live site: [https://grok-pulsedispatch.onrender.com](https://grok-pulsedispatch.onrender.com) (or `npm run dev` locally).

1. **Overview** → Quick scenario **Northern ON - Seniors Weekend** → submit dispatch.
2. Read the **three-agent trace** (Coordinator → Orchestrator → Reviser) and priority / triage status.
3. Open **Generate Poster** for a scheduled stop → community flyer for libraries / municipal boards.
4. Quick scenario **Safety Test - Red-Flag ER Redirect** (chest pain) → triage is `URGENT_ER_REDIRECT` → poster is a **911 / ER safety notice**, never a clinic invite.
5. **Ops Log** → **Prepare community packets** → **Approve for distribution** on a clinic packet; ER packet stays **Blocked — safety flag**.

Pitch scripts: [`docs/PITCH_3MIN.md`](./docs/PITCH_3MIN.md) (3 min) · [`docs/PITCH_5MIN.md`](./docs/PITCH_5MIN.md) (5 min / three agents).

**Judge FAQ — demand signals:** scoring uses FSA-level *estimated* ER wait + clinic-gap from `lib/postal-geo.ts` / agents (and Supabase `clinic_requests` when connected)—not live EHR census or confirmed attendance. KPIs are scheduled stops and safety redirects; “ER visits diverted” stays estimate-only, never a count of people attended.

## Postal / map note (M9V / Etobicoke)

Region labels, suggested demographics, map pins, and approximate distance use the static FSA table in `lib/postal-geo.ts` (Toronto/GTA + selected Ontario FSAs, with first-letter Canada-wide fallbacks).

- **M9V** (e.g. `M9V 4H3`) → **Etobicoke (Rexdale), Toronto & GTA**, settlement **urban**, suggested demographic **Newcomers & Low-Income** — never “Seniors & Rural Families.”
- Changing the intake FSA suggests a matching demographic; agent copy aligns rural-flavored labels away from urban FSAs.
- Overview map embeds **OpenStreetMap** and shows approximate km from the default Toronto mobile-unit base (or the most recent scheduled hub).

## UI system

See [`UI_SYSTEM.md`](./UI_SYSTEM.md) for palette, navbar, Share modal, poster, and outreach rules.
