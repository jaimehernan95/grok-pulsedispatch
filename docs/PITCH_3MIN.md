# PulseDispatch — 3-minute pitch

Spoken script for demo day. Present tense. Aim ≤450 words. Beat times are cues, not hard stops. Longer three-agent track: [`PITCH_5MIN.md`](./PITCH_5MIN.md).

---

### 0:00–0:35 — The gap

Live app: grok-pulsedispatch.onrender.com. Code: github.com/jaimehernan95/grok-pulsedispatch.

Underserved communities wait too long for basic care—especially after hours and weekends. Walk-ins close; ER waits stretch past five or six hours. Seniors in Northern Ontario, newcomers in the GTA, students downtown: different postal codes, same access gap.

PulseDispatch is a multi-agent dispatcher for mobile clinic stops. Postal code, demographic, and care need become a prioritized stop plan—fast enough to show live, careful enough that emergencies never get a clinic flyer.

---

### 0:35–1:15 — AI agents

Open the live demo. On Overview, load **Northern ON – Seniors Weekend** (`P3A 1C4`). Hit dispatch. Three agents run:

1. **Coordinator** maps FSA → region, wait pressure, clinic gap.
2. **Orchestrator** proposes a mobile stop and priority score.
3. **Reviser** checks safety and equity before we treat the stop as verified.

Judges see the agent trace on the same page. **Demo store** badge means seeded districts and real scoring shapes—no secrets required.

---

### 1:15–1:55 — Poster + human gate

**Generate Poster** on a scheduled stop → community flyer for libraries: region, slot, services, 911 line, QR. Ops Log → **Prepare community packets** → **Approve for distribution**. Approval updates draft status only—the human gate before any outreach leaves the screen.

---

### 1:55–2:30 — Safety first

**Safety Test – Red-Flag ER Redirect**—chest pain. Triage is `URGENT_ER_REDIRECT`. Poster is a 911 / ER safety notice, never a clinic invite. Outreach packet stays **blocked**. AI speeds dispatch; clinical rules keep people safe.

---

### 2:30–2:50 — Judge FAQ: “How do you know demand?”

Honest answer: this demo scores **FSA-level estimated ER wait** and **clinic-gap** from the local postal map plus agent analysis—and `clinic_requests` in Supabase when connected. It is **not** live hospital EHR census, wait-line cameras, or confirmed attendance. What the screen can prove: **safety redirects** and **scheduled stops**. Any “ER visits diverted” language is an **estimate**, never a KPI of people attended.

---

### 2:50–3:00 — Close

Find the gap, score the stop, print for the community, approve before outreach—never confuse an ER with a flyer. Thank you.
