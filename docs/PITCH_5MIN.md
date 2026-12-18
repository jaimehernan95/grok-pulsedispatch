# PulseDispatch — 5-minute / three agents

Longer spoken track when judges want the agent story. Present tense. Live app: grok-pulsedispatch.onrender.com. Companion 3-minute script: [`PITCH_3MIN.md`](./PITCH_3MIN.md).

---

### 0:00–0:45 — Why three agents

Underserved and after-hours care is a routing problem: who needs a mobile stop, where, and when is it unsafe to invite anyone at all. PulseDispatch runs **three agents in sequence** on every request, then a **human** owns outreach.

Demo path stays the same: Northern Ontario preset → agent trace → poster → ER safety gate → Ops Log approve.

---

### 0:45–1:45 — Coordinator = postal + gap info

**Coordinator** takes the postal / FSA and need. It maps region and settlement (urban vs rural), pulls **estimated ER wait** and **clinic-gap** from the local postal table, and frames the access gap for that demographic and time window.

This is gap *info*, not live hospital EHR. Judges see the Coordinator card on Overview after **Schedule mobile clinic**.

---

### 1:45–2:45 — Orchestrator = schedule / unit

**Orchestrator** turns that gap into a plan: mobile unit assignment, hub / slot language, and a priority score—or, if red flags fire, an immediate ER path instead of a clinic stop.

On a Northern ON seniors weekend run, you get a scheduled hub window. On chest pain, you get “do not wait for mobile clinic.”

---

### 2:45–3:45 — Reviser = verify or ER redirect

**Reviser** is the safety and equity check. It **verifies** a non-urgent mobile stop, or issues a **safety override** → `URGENT_ER_REDIRECT`.

Verified stops can become library flyers. ER redirects become a 911 / ER **safety notice**—never a clinic invite. Outreach packets for those rows stay **blocked**.

---

### 3:45–4:30 — Human approves outreach

Agents propose. **Ops Log → Prepare community packets → Approve for distribution** is the human gate. Approval only flips on-screen draft status; nothing auto-sends to libraries or hubs.

---

### 4:30–5:00 — Close

Coordinator informs, Orchestrator schedules, Reviser verifies or redirects, human approves outreach. That is the five-minute story. Thank you.
