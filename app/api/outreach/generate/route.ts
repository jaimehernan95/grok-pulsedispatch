import { NextResponse } from 'next/server';
import { listDispatchRecords } from '@/lib/dispatch-store';
import { generateOutreachPackets } from '@/lib/outreach';

/**
 * Optional packet generator. Reads the same dispatch store as GET /api/dispatch
 * and does not mutate scoring or dispatch request/response shapes.
 */
export async function POST() {
  try {
    const { records, source } = await listDispatchRecords();
    const { packets, skippedUrgent, eligible } = generateOutreachPackets(records);

    return NextResponse.json({
      packets,
      skippedUrgent,
      eligible,
      source,
      steps: [
        'reading_schedule',
        'generating',
        'safety_flags',
        'ready_for_approval',
      ] as const,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to generate outreach packets',
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}
