# PulseDispatch UI System

Light healthcare console for mobile-clinic dispatch and ER offloading.

## Palette

| Token | Hex | Use |
| --- | --- | --- |
| Canvas | `#F8FAFC` | Page background |
| Card | `#FFFFFF` | Panels, forms, tables |
| Border | `#E2E8F0` | Dividers and card edges |
| Primary teal | `#0F766E` | Brand, primary CTAs, active nav |
| Text | `#0F172A` | Headings and body |
| Muted | `#64748B` | Supporting copy |
| ER / urgent | `#DC2626` | Safety redirects, red-flag states |
| Pending / high wait | `#D97706` | Pending triage, amber alerts |
| Scheduled / covered | `#059669` | Confirmed mobile stops |

## Layout chrome

- Navbar height ≤ 64px.
- Left: PulseDispatch brand.
- Center (md+): in-page section switcher — Overview / Districts / Schedule / Ops Log.
- Mobile (&lt; md): bottom segment control with ≥44px tap targets; selected segment uses primary teal; switching scrolls the active panel into view.
- Right: Share + Add Request. No QR in the navbar.
- Share opens a modal with a 240×240 QR for the **current origin**, Copy Link, and X / LinkedIn / Email.

## Overview (judge demo path)

Keep intake + three-agent trace on Overview. Section views must not hollow out the dispatch demo.

## Status language

- Demo store vs Supabase badge from `/api/dispatch` `source`.
- KPI counts come from real dispatch records only (no invented diversion estimates).

## Community posters / flyers (Prompt 2)

- **Generate Poster** on district cards, stop cards, and schedule rows.
- Print route: `/poster/[id]` (US Letter). App chrome hidden in print CSS.
- Flyer fields come from the dispatch record only: postal/region, `scheduled_slot`, services/`need_description`, 911 safety line, QR to that poster URL, library/municipality footer.
- `URGENT_ER_REDIRECT` → safety notice (call 911 / ER), never a clinic invitation.
- Actions: Copy announcement, Copy share snippet, Print.

## Outreach outbox (Prompt 3)

- Lives under **Ops Log** on the same dashboard.
- **Prepare community packets** builds packets from upcoming / verified stops (Supabase or Demo store).
- Each eligible packet: announcement text, `/poster/[id]` link, hub list (library / municipal / community center).
- `URGENT_ER_REDIRECT` rows are **blocked** with a safety flag — never clinic-invite packets.
- Step log: reading schedule → generating → safety flags → ready for approval.
- **Approve for distribution** updates draft status on screen only (human gate; no auto-send).
