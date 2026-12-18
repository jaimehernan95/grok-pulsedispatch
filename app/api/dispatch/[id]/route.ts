import { NextResponse } from 'next/server';
import { getDispatchRecord } from '@/lib/dispatch-store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Missing dispatch id' }, { status: 400 });
  }

  const { record, source } = await getDispatchRecord(id);
  if (!record) {
    return NextResponse.json({ error: 'Dispatch record not found' }, { status: 404 });
  }

  return NextResponse.json({ record, source });
}
