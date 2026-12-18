import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getDispatchRecord, memoryStore } from '@/lib/dispatch-store';
import { isUrgentRedirect } from '@/lib/poster';
import PosterClient from './poster-client';

type PageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  // Seed ids only; runtime local-* posters resolve dynamically via getDispatchRecord.
  return memoryStore.filter((r) => r.id.startsWith('demo-')).map((record) => ({ id: record.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { record } = await getDispatchRecord(id);
  if (!record) {
    return { title: 'Poster not found · PulseDispatch' };
  }
  const urgent = isUrgentRedirect(record.triage_status);
  return {
    title: urgent
      ? `Safety notice · ${record.postal_code} · PulseDispatch`
      : `Clinic flyer · ${record.postal_code} · PulseDispatch`,
    description: urgent
      ? `Emergency safety notice for ${record.region_name}`
      : `Community mobile clinic flyer for ${record.region_name}`,
  };
}

function PosterFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] px-4 text-sm text-[var(--muted)]">
      Loading poster…
    </div>
  );
}

async function PosterBody({ params }: Pick<PageProps, 'params'>) {
  // Fresh dispatches land in the shared memory store; skip static cache for local-* ids.
  await connection();
  const { id } = await params;
  const { record } = await getDispatchRecord(id);

  if (!record) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--canvas)] px-4 text-center">
        <h1 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold text-[var(--text)]">
          Poster not found
        </h1>
        <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
          No dispatch record matches id <code className="text-[var(--text)]">{id}</code>. Open
          Generate Poster from a live stop on the dashboard.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  return <PosterClient record={record} />;
}

export default function PosterPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PosterFallback />}>
      <PosterBody params={params} />
    </Suspense>
  );
}
