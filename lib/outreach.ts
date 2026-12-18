import type { DispatchRecord } from '@/lib/dispatch-types';
import { buildAnnouncement, isUrgentRedirect } from '@/lib/poster';

export type OutreachDraftStatus = 'draft' | 'ready' | 'approved' | 'blocked';

export type OutreachPipelineStep =
  | 'idle'
  | 'reading_schedule'
  | 'generating'
  | 'safety_flags'
  | 'ready_for_approval';

export interface OutreachPacket {
  id: string;
  recordId: string;
  postalCode: string;
  regionName: string;
  scheduledSlot: string;
  triageStatus: string;
  announcement: string;
  posterPath: string;
  hubs: string[];
  draftStatus: OutreachDraftStatus;
  safetyFlag?: string;
}

export const OUTREACH_STEP_LABELS: Record<OutreachPipelineStep, string> = {
  idle: 'Idle',
  reading_schedule: 'Reading schedule',
  generating: 'Generating packets',
  safety_flags: 'Checking safety flags',
  ready_for_approval: 'Ready for approval',
};

/** Community hubs that receive print packets — not clinic invite venues for ER redirects. */
export function hubsForRecord(record: DispatchRecord): string[] {
  const region = record.region_name.trim() || 'Local';
  const postal = record.postal_code.trim();
  return [
    `${region} Public Library`,
    `${region} Municipal Office`,
    `${region} Community Center${postal ? ` (${postal})` : ''}`,
  ];
}

export function buildOutreachPacket(record: DispatchRecord): OutreachPacket {
  const urgent = isUrgentRedirect(record.triage_status);
  return {
    id: `packet-${record.id}`,
    recordId: record.id,
    postalCode: record.postal_code,
    regionName: record.region_name,
    scheduledSlot: record.scheduled_slot,
    triageStatus: record.triage_status,
    announcement: buildAnnouncement(record),
    posterPath: `/poster/${record.id}`,
    hubs: hubsForRecord(record),
    draftStatus: urgent ? 'blocked' : 'ready',
    safetyFlag: urgent
      ? 'URGENT_ER_REDIRECT — no clinic invite packet. Safety notice only; do not distribute as a community stop flyer.'
      : undefined,
  };
}

/**
 * Build outreach packets from upcoming / verified stops.
 * Clinic-invite packets are produced for MOBILE_CLINIC_DISPATCH and TELEHEALTH_PLUS_MOBILE.
 * URGENT_ER_REDIRECT rows are included as blocked safety-flagged entries (not clinic invites).
 */
export function generateOutreachPackets(records: DispatchRecord[]): {
  packets: OutreachPacket[];
  skippedUrgent: number;
  eligible: number;
} {
  const packets = records.map(buildOutreachPacket);
  const skippedUrgent = packets.filter((p) => p.draftStatus === 'blocked').length;
  const eligible = packets.filter((p) => p.draftStatus !== 'blocked').length;
  return { packets, skippedUrgent, eligible };
}
