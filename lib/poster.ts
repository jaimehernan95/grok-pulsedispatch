import type { DispatchRecord } from '@/lib/dispatch-types';

export function isUrgentRedirect(status: string) {
  return status === 'URGENT_ER_REDIRECT';
}

export function posterQrUrl(posterAbsoluteUrl: string, size = 180) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(posterAbsoluteUrl)}`;
}

export function servicesFromRecord(record: DispatchRecord): string[] {
  return record.need_description
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function buildAnnouncement(record: DispatchRecord): string {
  if (record.triage_status === 'URGENT_ER_REDIRECT') {
    return [
      `SAFETY NOTICE — ${record.region_name} (${record.postal_code})`,
      `Reported need: ${record.need_description}`,
      `Status: ${record.scheduled_slot}`,
      'This is not a clinic invitation. If you or someone nearby has emergency symptoms, call 911 or go to the nearest ER immediately.',
      'PulseDispatch · Community libraries & municipal partners',
    ].join('\n\n');
  }

  return [
    `Community mobile clinic stop — ${record.region_name}`,
    `Postal / region: ${record.postal_code}`,
    `When: ${record.scheduled_slot}`,
    `Services from this request: ${record.need_description}`,
    'If you have chest pain, trouble breathing, stroke signs, or other emergencies — call 911. Do not wait for the mobile clinic.',
    'PulseDispatch · Community libraries & municipal partners',
  ].join('\n\n');
}

export function buildShareSnippet(record: DispatchRecord, posterUrl: string): string {
  if (record.triage_status === 'URGENT_ER_REDIRECT') {
    return `Safety notice for ${record.region_name} (${record.postal_code}): ${record.scheduled_slot}. Call 911 / go to ER — not a clinic invite. ${posterUrl}`;
  }
  return `Mobile clinic stop in ${record.region_name} (${record.postal_code}): ${record.scheduled_slot}. Services: ${record.need_description}. Emergencies: call 911. ${posterUrl}`;
}
