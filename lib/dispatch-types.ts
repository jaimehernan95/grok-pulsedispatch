export interface DispatchRecord {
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

export type DispatchSource = 'supabase' | 'memory';
