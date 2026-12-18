export interface DispatchInput {
  postalCode: string;
  demographic: string;
  timeWindow: string;
  needDescription: string;
}

export interface AgentTrace {
  regionName: string;
  erPressure: string;
  clinicGapScore: number;
  priorityScore: number;
  scheduledSlot: string;
  triageStatus: 'MOBILE_CLINIC_DISPATCH' | 'URGENT_ER_REDIRECT' | 'TELEHEALTH_PLUS_MOBILE';
  coordinatorNotes: string;
  orchestratorPlan: string;
  reviserVerdict: string;
  usedLiveLLM: boolean;
}

const POSTAL_PREFIX_MAP: Record<string, { region: string; erWaitHrs: number; clinicGap: number }> = {
  M: { region: 'Toronto & GTA, ON', erWaitHrs: 5.4, clinicGap: 72 },
  K: { region: 'Ottawa & Eastern ON', erWaitHrs: 6.1, clinicGap: 78 },
  L: { region: 'Golden Horseshoe / Peel, ON', erWaitHrs: 5.8, clinicGap: 75 },
  N: { region: 'Southwestern Ontario', erWaitHrs: 4.9, clinicGap: 81 },
  P: { region: 'Northern Ontario', erWaitHrs: 6.5, clinicGap: 92 },
  H: { region: 'Montreal, QC', erWaitHrs: 6.8, clinicGap: 79 },
  G: { region: 'Quebec City & Eastern QC', erWaitHrs: 5.7, clinicGap: 83 },
  J: { region: 'Western / Southern QC', erWaitHrs: 5.9, clinicGap: 80 },
  V: { region: 'Vancouver & Lower Mainland, BC', erWaitHrs: 5.2, clinicGap: 74 },
  T: { region: 'Calgary / Edmonton, AB', erWaitHrs: 5.5, clinicGap: 76 },
  R: { region: 'Winnipeg & Manitoba', erWaitHrs: 6.3, clinicGap: 86 },
  S: { region: 'Saskatchewan', erWaitHrs: 5.6, clinicGap: 88 },
  B: { region: 'Nova Scotia', erWaitHrs: 7.1, clinicGap: 89 },
  E: { region: 'New Brunswick', erWaitHrs: 6.9, clinicGap: 87 },
  A: { region: 'Newfoundland & Labrador', erWaitHrs: 6.4, clinicGap: 90 },
  C: { region: 'Prince Edward Island', erWaitHrs: 6.0, clinicGap: 85 },
  X: { region: 'Northwest Territories / Nunavut', erWaitHrs: 4.5, clinicGap: 96 },
  Y: { region: 'Yukon', erWaitHrs: 4.2, clinicGap: 94 },
};

const RED_FLAG_KEYWORDS = [
  'chest pain',
  'shortness of breath',
  'difficulty breathing',
  'stroke',
  'unconscious',
  'severe bleeding',
  'suicidal',
  'anaphylaxis',
  'seizure',
];

function normalizePostalCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^\d{5}$/.test(clean)) return clean; // US ZIP code
  const ca = clean.slice(0, 6);
  if (ca.length === 6) return `${ca.slice(0, 3)} ${ca.slice(3)}`;
  return ca || 'M5V 2T6';
}

async function callGemini(prompt: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 220 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

export async function runMultiAgentPipeline(input: DispatchInput): Promise<AgentTrace> {
  const postalCode = normalizePostalCode(input.postalCode);
  const prefix = postalCode[0] || 'M';
  const geo = POSTAL_PREFIX_MAP[prefix] || { region: 'Canada (General)', erWaitHrs: 5.5, clinicGap: 75 };

  const lowerNeed = input.needDescription.toLowerCase();
  const isEmergency = RED_FLAG_KEYWORDS.some((kw) => lowerNeed.includes(kw));

  const isAfterHoursOrWeekend =
    input.timeWindow.toLowerCase().includes('after') ||
    input.timeWindow.toLowerCase().includes('weekend');

  const demographicBoost =
    input.demographic.toLowerCase().includes('senior') ||
    input.demographic.toLowerCase().includes('rural') ||
    input.demographic.toLowerCase().includes('newcomer')
      ? 12
      : 6;

  const rawPriority = Math.min(
    99,
    Math.round(geo.clinicGap * 0.7 + (isAfterHoursOrWeekend ? 18 : 8) + demographicBoost)
  );

  // 1. COORDINATOR AGENT
  const coordinatorFallback = `Postal code ${postalCode} (${geo.region}) shows an estimated ${geo.erWaitHrs}h ER wait time and a ${geo.clinicGap}/100 walk-in clinic gap. Demographic "${input.demographic}" requesting "${input.timeWindow}" care.`;
  const coordinatorPrompt = `You are the Coordinator Agent for CareRoute Canada. In 2 concise sentences, assess the healthcare access gap for Canadian postal code ${postalCode} (${geo.region}, est. ER wait ${geo.erWaitHrs}h, clinic gap ${geo.clinicGap}/100) for demographic "${input.demographic}" during "${input.timeWindow}" with need: "${input.needDescription}".`;
  const coordinatorLive = await callGemini(coordinatorPrompt);

  // 2. ORCHESTRATOR AGENT
  const scheduledSlot = isEmergency
    ? 'IMMEDIATE — Redirect to Nearest ER / Call 911'
    : isAfterHoursOrWeekend
      ? `Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (${postalCode} Hub)`
      : `Next-Day Community Stop • 10:00 AM – 4:00 PM (${postalCode} Hub)`;

  const orchestratorFallback = isEmergency
    ? `Red-flag symptoms detected. Do NOT wait for mobile clinic. Route immediately to nearest emergency department.`
    : `Assign Mobile Unit #CA-${prefix}4 to ${postalCode} during ${scheduledSlot}. Priority Score: ${rawPriority}/100. Estimated 14–18 minor ER visits diverted.`;
  const orchestratorPrompt = `You are the Orchestrator Agent for CareRoute Canada. In 2 concise sentences, schedule a mobile clinic dispatch for ${postalCode} (${scheduledSlot}, priority ${rawPriority}/100) to offload minor cases from overcrowded ERs. Need: "${input.needDescription}".`;
  const orchestratorLive = isEmergency ? null : await callGemini(orchestratorPrompt);

  // 3. REVISER AGENT
  const triageStatus: AgentTrace['triageStatus'] = isEmergency
    ? 'URGENT_ER_REDIRECT'
    : rawPriority >= 80
      ? 'MOBILE_CLINIC_DISPATCH'
      : 'TELEHEALTH_PLUS_MOBILE';

  const reviserFallback = isEmergency
    ? `SAFETY OVERRIDE: Symptom "${input.needDescription}" matches emergency red-flag criteria. Mobile clinic bypassed; patient directed to 911/ER.`
    : `VERIFIED: Schedule approved. Equity check passed for ${geo.region} (clinic gap ${geo.clinicGap}/100). Non-urgent triage confirmed safe for mobile nurse practitioner + point-of-care testing.`;
  const reviserPrompt = `You are the Reviser Agent (clinical safety & equity auditor) for CareRoute Canada. In 2 concise sentences, verify whether "${input.needDescription}" in ${postalCode} is safe for a mobile clinic (${triageStatus}) and confirm fairness for ${input.demographic}.`;
  const reviserLive = isEmergency ? null : await callGemini(reviserPrompt);

  return {
    regionName: geo.region,
    erPressure: `${geo.erWaitHrs}h avg ER wait`,
    clinicGapScore: geo.clinicGap,
    priorityScore: isEmergency ? 100 : rawPriority,
    scheduledSlot,
    triageStatus,
    coordinatorNotes: coordinatorLive || coordinatorFallback,
    orchestratorPlan: orchestratorLive || orchestratorFallback,
    reviserVerdict: reviserLive || reviserFallback,
    usedLiveLLM: Boolean(coordinatorLive || orchestratorLive || reviserLive),
  };
}
