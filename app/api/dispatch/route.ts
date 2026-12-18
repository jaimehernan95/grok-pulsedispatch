import { NextResponse } from 'next/server';
import { runMultiAgentPipeline } from '@/lib/agents';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface DispatchRecord {
  id: string;
  created_at: string;
  postal_code: string;
  region_name: string;
  demographic: string;
  time_window: string;
  need_description: string;
  priority_score: number;
  scheduled_slot: string;
  triage_status: string;
  coordinator_notes: string;
  orchestrator_plan: string;
  reviser_verdict: string;
}

/** Expanded demo seed (~10 districts) when Supabase is not configured. */
const memoryStore: DispatchRecord[] = [
  {
    id: 'demo-1',
    created_at: new Date().toISOString(),
    postal_code: 'P3A 1C4',
    region_name: 'Northern Ontario',
    demographic: 'Seniors & Rural Families',
    time_window: 'Weekend (Sat–Sun)',
    need_description: 'Minor respiratory infections, prescription renewals, blood pressure checks',
    priority_score: 94,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (P3A 1C4 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code P3A 1C4 (Northern Ontario) shows an estimated 6.5h ER wait time and a 92/100 walk-in clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-P4 to P3A 1C4 during Weekend evenings. Priority Score: 94/100.',
    reviser_verdict:
      'VERIFIED: Schedule approved. Equity check passed for Northern Ontario; non-urgent triage confirmed safe.',
  },
  {
    id: 'demo-2',
    created_at: new Date().toISOString(),
    postal_code: 'M5V 2T6',
    region_name: 'Toronto & GTA, ON',
    demographic: 'Students & Young Adults',
    time_window: 'After-Hours (6 PM – 11 PM)',
    need_description: 'High fever, sore throat, earache (no walk-in clinics open)',
    priority_score: 78,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (M5V 2T6 Hub)',
    triage_status: 'TELEHEALTH_PLUS_MOBILE',
    coordinator_notes:
      'Postal code M5V 2T6 (Toronto & GTA, ON) shows an estimated 5.4h ER wait time and a 72/100 walk-in clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-M4 to M5V 2T6 during after-hours. Priority Score: 78/100.',
    reviser_verdict:
      'VERIFIED: Telehealth-first with mobile backup approved for after-hours student care.',
  },
  {
    id: 'demo-3',
    created_at: new Date().toISOString(),
    postal_code: 'K1A 0B1',
    region_name: 'Ottawa & Eastern ON',
    demographic: 'Newcomers & Low-Income',
    time_window: 'Weekend (Sat–Sun)',
    need_description: 'Vaccination catch-up, mild UTI symptoms, medication counseling',
    priority_score: 86,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (K1A 0B1 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code K1A 0B1 (Ottawa & Eastern ON) shows an estimated 6.1h ER wait and a 78/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-K4 to K1A 0B1. Priority Score: 86/100.',
    reviser_verdict:
      'VERIFIED: Equity check passed for newcomer-focused weekend stop.',
  },
  {
    id: 'demo-4',
    created_at: new Date().toISOString(),
    postal_code: 'L5B 3Y4',
    region_name: 'Golden Horseshoe / Peel, ON',
    demographic: 'General Community',
    time_window: 'After-Hours (6 PM – 11 PM)',
    need_description: 'Sprained ankle wrap, tetanus shot follow-up, allergy refill',
    priority_score: 82,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (L5B 3Y4 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code L5B 3Y4 (Golden Horseshoe / Peel, ON) shows a 5.8h ER wait and 75/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-L4 to L5B 3Y4. Priority Score: 82/100.',
    reviser_verdict:
      'VERIFIED: Non-urgent after-hours needs safe for mobile NP care.',
  },
  {
    id: 'demo-5',
    created_at: new Date().toISOString(),
    postal_code: 'N2G 4J3',
    region_name: 'Southwestern Ontario',
    demographic: 'Seniors & Rural Families',
    time_window: 'Weekday Daytime',
    need_description: 'Diabetes checkup, blood pressure refill, minor wound care',
    priority_score: 74,
    scheduled_slot: 'Next-Day Community Stop • 10:00 AM – 4:00 PM (N2G 4J3 Hub)',
    triage_status: 'TELEHEALTH_PLUS_MOBILE',
    coordinator_notes:
      'Postal code N2G 4J3 (Southwestern Ontario) shows a 4.9h ER wait and 81/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-N4 to N2G 4J3 daytime hub. Priority Score: 74/100.',
    reviser_verdict:
      'VERIFIED: Daytime senior care suitable for telehealth plus mobile support.',
  },
  {
    id: 'demo-6',
    created_at: new Date().toISOString(),
    postal_code: 'H2X 1Y4',
    region_name: 'Montreal, QC',
    demographic: 'Students & Young Adults',
    time_window: 'After-Hours (6 PM – 11 PM)',
    need_description: 'Strep throat screening, contraception counseling, mild rash',
    priority_score: 85,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (H2X 1Y4 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code H2X 1Y4 (Montreal, QC) shows a 6.8h ER wait and 79/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-H4 to H2X 1Y4. Priority Score: 85/100.',
    reviser_verdict:
      'VERIFIED: After-hours student stop approved.',
  },
  {
    id: 'demo-7',
    created_at: new Date().toISOString(),
    postal_code: 'V6B 1A1',
    region_name: 'Vancouver & Lower Mainland, BC',
    demographic: 'Newcomers & Low-Income',
    time_window: 'Weekend (Sat–Sun)',
    need_description: 'Cold/flu assessment, prescription renewal, blood sugar check',
    priority_score: 80,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (V6B 1A1 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code V6B 1A1 (Vancouver & Lower Mainland, BC) shows a 5.2h ER wait and 74/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-V4 to V6B 1A1. Priority Score: 80/100.',
    reviser_verdict:
      'VERIFIED: Weekend affordable-care stop approved.',
  },
  {
    id: 'demo-8',
    created_at: new Date().toISOString(),
    postal_code: 'T2P 1J9',
    region_name: 'Calgary / Edmonton, AB',
    demographic: 'General Community',
    time_window: 'After-Hours (6 PM – 11 PM)',
    need_description: 'Ear infection, UTI symptoms, suture removal',
    priority_score: 83,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (T2P 1J9 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code T2P 1J9 (Calgary / Edmonton, AB) shows a 5.5h ER wait and 76/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-T4 to T2P 1J9. Priority Score: 83/100.',
    reviser_verdict:
      'VERIFIED: Non-urgent after-hours triage confirmed safe.',
  },
  {
    id: 'demo-9',
    created_at: new Date().toISOString(),
    postal_code: 'R3C 0A1',
    region_name: 'Winnipeg & Manitoba',
    demographic: 'Seniors & Rural Families',
    time_window: 'Weekend (Sat–Sun)',
    need_description: 'COPD check-in, inhaler technique, blood pressure monitoring',
    priority_score: 91,
    scheduled_slot: 'Sat/Sun & Weeknights • 6:00 PM – 11:00 PM (R3C 0A1 Hub)',
    triage_status: 'MOBILE_CLINIC_DISPATCH',
    coordinator_notes:
      'Postal code R3C 0A1 (Winnipeg & Manitoba) shows a 6.3h ER wait and 86/100 clinic gap.',
    orchestrator_plan:
      'Assign Mobile Unit #CA-R4 to R3C 0A1. Priority Score: 91/100.',
    reviser_verdict:
      'VERIFIED: High-gap region weekend dispatch approved.',
  },
  {
    id: 'demo-10',
    created_at: new Date().toISOString(),
    postal_code: 'B3H 4R2',
    region_name: 'Nova Scotia',
    demographic: 'General Community',
    time_window: 'After-Hours (6 PM – 11 PM)',
    need_description: 'Sudden chest pain and shortness of breath',
    priority_score: 100,
    scheduled_slot: 'IMMEDIATE — Redirect to Nearest ER / Call 911',
    triage_status: 'URGENT_ER_REDIRECT',
    coordinator_notes:
      'Postal code B3H 4R2 (Nova Scotia) shows a 7.1h ER wait and 89/100 clinic gap — red-flag symptoms present.',
    orchestrator_plan:
      'Red-flag symptoms detected. Do NOT wait for mobile clinic. Route immediately to nearest emergency department.',
    reviser_verdict:
      'SAFETY OVERRIDE: Symptom matches emergency red-flag criteria. Mobile clinic bypassed; patient directed to 911/ER.',
  },
];

export async function GET() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('clinic_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12);

    if (!error && data) {
      return NextResponse.json({ records: data, source: 'supabase' });
    }
  }

  return NextResponse.json({ records: memoryStore, source: 'memory' });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const postalCode = String(body.postalCode || 'M5V 2T6').trim().slice(0, 12);
    const demographic = String(body.demographic || 'Students & Young Adults').trim().slice(0, 80);
    const timeWindow = String(body.timeWindow || 'After-Hours (6 PM – 11 PM)').trim().slice(0, 80);
    const needDescription = String(
      body.needDescription || 'Fever, sore throat, minor sprain'
    ).trim().slice(0, 500);

    if (!postalCode || !needDescription) {
      return NextResponse.json({ error: 'Postal code and need description are required.' }, { status: 400 });
    }

    const trace = await runMultiAgentPipeline({
      postalCode,
      demographic,
      timeWindow,
      needDescription,
    });

    const record: Omit<DispatchRecord, 'id' | 'created_at'> = {
      postal_code: postalCode.toUpperCase(),
      region_name: trace.regionName,
      demographic,
      time_window: timeWindow,
      need_description: needDescription,
      priority_score: trace.priorityScore,
      scheduled_slot: trace.scheduledSlot,
      triage_status: trace.triageStatus,
      coordinator_notes: trace.coordinatorNotes,
      orchestrator_plan: trace.orchestratorPlan,
      reviser_verdict: trace.reviserVerdict,
    };

    let savedRecord: DispatchRecord = {
      id: `local-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...record,
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('clinic_requests')
        .insert([record])
        .select()
        .single();

      if (!error && data) {
        savedRecord = data as DispatchRecord;
      }
    } else {
      memoryStore.unshift(savedRecord);
    }

    return NextResponse.json({ trace, record: savedRecord });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to run dispatch pipeline' },
      { status: 500 }
    );
  }
}
