import { NextResponse } from 'next/server';
import { runMultiAgentPipeline } from '@/lib/agents';
import { listDispatchRecords, memoryStore } from '@/lib/dispatch-store';
import type { DispatchRecord } from '@/lib/dispatch-types';
import { alignDemographicForRegion } from '@/lib/postal-geo';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export async function GET() {
  const { records, source } = await listDispatchRecords();
  return NextResponse.json({ records, source });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const postalCode = String(body.postalCode || 'M5V 2T6').trim().slice(0, 12);
    const demographicRaw = String(body.demographic || 'Students & Young Adults').trim().slice(0, 80);
    const timeWindow = String(body.timeWindow || 'After-Hours (6 PM – 11 PM)').trim().slice(0, 80);
    const needDescription = String(
      body.needDescription || 'Fever, sore throat, minor sprain'
    ).trim().slice(0, 500);

    if (!postalCode || !needDescription) {
      return NextResponse.json({ error: 'Postal code and need description are required.' }, { status: 400 });
    }

    // Scoring still uses the submitted demographic; stored/agent-facing label is region-aligned
    // so urban FSAs (e.g. M9V Etobicoke) are never persisted as "Rural".
    const demographic = alignDemographicForRegion(postalCode, demographicRaw);

    const trace = await runMultiAgentPipeline({
      postalCode,
      demographic: demographicRaw,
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
