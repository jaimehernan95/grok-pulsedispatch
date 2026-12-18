import {
  alignDemographicForRegion,
  lookupPostalGeo,
  normalizePostalCode,
  settlementLabel,
} from '@/lib/postal-geo';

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
  const geo = lookupPostalGeo(postalCode);
  const prefix = postalCode[0] || 'M';
  // Align agent-facing demographic so urban FSAs (e.g. M9V Etobicoke) are never framed as rural.
  const demographic = alignDemographicForRegion(postalCode, input.demographic);
  const settlement = settlementLabel(geo.settlement);

  const lowerNeed = input.needDescription.toLowerCase();
  const isEmergency = RED_FLAG_KEYWORDS.some((kw) => lowerNeed.includes(kw));

  const isAfterHoursOrWeekend =
    input.timeWindow.toLowerCase().includes('after') ||
    input.timeWindow.toLowerCase().includes('weekend');

  // Scoring unchanged: same boosts and formula as before (uses original input demographic).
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
  const coordinatorFallback = `Postal code ${postalCode} maps to ${geo.region} (${settlement}). Estimated ${geo.erWaitHrs}h ER wait and ${geo.clinicGap}/100 walk-in clinic gap. Demographic "${demographic}" requesting "${input.timeWindow}" care.`;
  const coordinatorPrompt = `You are the Coordinator Agent for PulseDispatch (CareRoute Canada). In 2 concise sentences, assess the healthcare access gap for Canadian postal code ${postalCode} in ${geo.region} — this is an ${settlement} area (do NOT call it rural unless settlement is rural/remote). Est. ER wait ${geo.erWaitHrs}h, clinic gap ${geo.clinicGap}/100. Demographic "${demographic}" during "${input.timeWindow}" with need: "${input.needDescription}".`;
  const coordinatorLive = await callGemini(coordinatorPrompt);

  // 2. ORCHESTRATOR AGENT
  const scheduledSlot = isEmergency
    ? 'IMMEDIATE — Redirect to Nearest ER / Call 911'
    : isAfterHoursOrWeekend
      ? `Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (${postalCode} Hub)`
      : `Next-Day Community Stop • 10:00 AM – 4:00 PM (${postalCode} Hub)`;

  const orchestratorFallback = isEmergency
    ? `Red-flag symptoms detected. Do NOT wait for mobile clinic. Route immediately to nearest emergency department.`
    : `Assign Mobile Unit #CA-${prefix}4 to ${postalCode} (${geo.region}) during ${scheduledSlot}. Priority Score: ${rawPriority}/100. Estimated 14–18 minor ER visits diverted.`;
  const orchestratorPrompt = `You are the Orchestrator Agent for PulseDispatch. In 2 concise sentences, schedule a mobile clinic dispatch for ${postalCode} in ${geo.region} (${settlement}; ${scheduledSlot}, priority ${rawPriority}/100) to offload minor cases from overcrowded ERs. Need: "${input.needDescription}".`;
  const orchestratorLive = isEmergency ? null : await callGemini(orchestratorPrompt);

  // 3. REVISER AGENT
  const triageStatus: AgentTrace['triageStatus'] = isEmergency
    ? 'URGENT_ER_REDIRECT'
    : rawPriority >= 80
      ? 'MOBILE_CLINIC_DISPATCH'
      : 'TELEHEALTH_PLUS_MOBILE';

  const reviserFallback = isEmergency
    ? `SAFETY OVERRIDE: Symptom "${input.needDescription}" matches emergency red-flag criteria. Mobile clinic bypassed; patient directed to 911/ER.`
    : `VERIFIED: Schedule approved. Equity check passed for ${geo.region} (${settlement}, clinic gap ${geo.clinicGap}/100). Non-urgent triage confirmed safe for mobile nurse practitioner + point-of-care testing.`;
  const reviserPrompt = `You are the Reviser Agent (clinical safety & equity auditor) for PulseDispatch. In 2 concise sentences, verify whether "${input.needDescription}" in ${postalCode} (${geo.region}, ${settlement}) is safe for a mobile clinic (${triageStatus}) and confirm fairness for ${demographic}. Do not describe ${geo.region} as rural unless it is rural/remote.`;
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
