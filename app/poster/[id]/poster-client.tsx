'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Printer,
  Share2,
  Truck,
} from 'lucide-react';
import type { DispatchRecord } from '@/lib/dispatch-types';
import {
  buildAnnouncement,
  buildShareSnippet,
  isUrgentRedirect,
  posterQrUrl,
  servicesFromRecord,
} from '@/lib/poster';

export default function PosterClient({ record }: { record: DispatchRecord }) {
  const [origin, setOrigin] = useState('');
  const [copiedAnnouncement, setCopiedAnnouncement] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const urgent = isUrgentRedirect(record.triage_status);
  const services = useMemo(() => servicesFromRecord(record), [record]);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const posterUrl = origin ? `${origin}/poster/${record.id}` : '';
  const qrSrc = posterUrl ? posterQrUrl(posterUrl, 180) : '';
  const announcement = useMemo(() => buildAnnouncement(record), [record]);
  const shareSnippet = useMemo(
    () => buildShareSnippet(record, posterUrl),
    [record, posterUrl]
  );

  async function copyText(text: string, kind: 'announcement' | 'snippet') {
    try {
      await navigator.clipboard?.writeText(text);
      if (kind === 'announcement') {
        setCopiedAnnouncement(true);
        setTimeout(() => setCopiedAnnouncement(false), 1800);
      } else {
        setCopiedSnippet(true);
        setTimeout(() => setCopiedSnippet(false), 1800);
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--text)]">
      <div className="poster-chrome border-b border-[var(--border)] bg-white">
        <div className="mx-auto flex max-w-[8.5in] flex-wrap items-center gap-2 px-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--canvas)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(announcement, 'announcement')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-medium hover:bg-[var(--canvas)]"
            >
              {copiedAnnouncement ? (
                <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedAnnouncement ? 'Copied' : 'Copy announcement'}
            </button>
            <button
              type="button"
              onClick={() => copyText(shareSnippet, 'snippet')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-medium hover:bg-[var(--canvas)]"
            >
              {copiedSnippet ? (
                <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
              {copiedSnippet ? 'Copied' : 'Copy share snippet'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[8.5in] px-4 py-6">
        <article
          className={`poster-sheet mx-auto flex min-h-[11in] flex-col border bg-white p-8 shadow-sm sm:p-10 ${
            urgent ? 'border-red-200' : 'border-[var(--border)]'
          }`}
        >
          <header className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-lg text-white ${
                  urgent ? 'bg-[var(--status-er)]' : 'bg-[var(--primary)]'
                }`}
              >
                {urgent ? <AlertTriangle className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
              </div>
              <div>
                <p className="font-[family-name:var(--font-fraunces)] text-xl font-semibold tracking-tight">
                  PulseDispatch
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {urgent ? 'Community safety notice' : 'Community mobile clinic flyer'}
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-[var(--muted)]">
              <p className="font-semibold text-[var(--text)]">{record.postal_code}</p>
              <p>{record.region_name}</p>
            </div>
          </header>

          {urgent ? (
            <div className="mt-8 flex flex-1 flex-col">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--status-er)]">
                Safety override — not a clinic invitation
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-fraunces)] text-3xl font-semibold leading-tight text-[var(--status-er)] sm:text-4xl">
                Call 911 or go to the nearest ER now
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text)]">
                A dispatch record for this area flagged emergency symptoms. Do not wait for a
                mobile clinic stop.
              </p>

              <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                  Reported need (from record)
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--text)]">
                  {record.need_description}
                </p>
                <p className="mt-4 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                  Status / slot (from record)
                </p>
                <p className="mt-1 text-base font-medium text-[var(--status-er)]">
                  {record.scheduled_slot}
                </p>
              </div>

              <ul className="mt-6 space-y-2 text-sm text-[var(--text)]">
                <li>• Chest pain, shortness of breath, stroke signs, severe bleeding → 911</li>
                <li>• Go to the nearest emergency department — do not delay for outreach flyers</li>
                <li>
                  • Region on file: {record.region_name} · Postal {record.postal_code}
                </li>
              </ul>
            </div>
          ) : (
            <div className="mt-8 flex flex-1 flex-col">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--primary)]">
                Affordable · after-hours · underserved care
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-fraunces)] text-3xl font-semibold leading-tight text-[var(--text)] sm:text-4xl">
                Mobile clinic stop near you
              </h1>
              <p className="mt-3 max-w-xl text-base text-[var(--muted)]">
                Walk-up care for {record.demographic.toLowerCase()} in {record.region_name}.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                    Postal / region
                  </p>
                  <p className="mt-1 text-lg font-semibold">{record.postal_code}</p>
                  <p className="text-sm text-[var(--muted)]">{record.region_name}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                    Scheduled slot
                  </p>
                  <p className="mt-1 text-base font-semibold leading-snug text-[var(--primary)]">
                    {record.scheduled_slot}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Window on request: {record.time_window}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                  Services from this request
                </p>
                <ul className="mt-2 space-y-1.5">
                  {services.map((service) => (
                    <li
                      key={service}
                      className="flex items-start gap-2 text-sm text-[var(--text)]"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                      {service}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[var(--text)]">
                <strong className="font-semibold text-[var(--status-er)]">911 safety line:</strong>{' '}
                Chest pain, trouble breathing, stroke signs, or other emergencies — call 911 or go
                to the ER. Do not wait for the mobile clinic.
              </div>
            </div>
          )}

          <footer className="mt-auto flex flex-wrap items-end justify-between gap-6 border-t border-[var(--border)] pt-6">
            <div className="max-w-sm text-xs leading-relaxed text-[var(--muted)]">
              <p className="font-semibold text-[var(--text)]">
                Community libraries &amp; municipal partners
              </p>
              <p className="mt-1">
                Post at your library, community centre, or municipal board. Content is generated
                from dispatch record {record.id} only — no invented calendar dates.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2">
              {qrSrc ? (
                <img
                  src={qrSrc}
                  alt="QR code linking to this poster URL"
                  width={180}
                  height={180}
                  className="rounded-md border border-[var(--border)] bg-white p-1"
                />
              ) : (
                <div className="flex h-[180px] w-[180px] items-center justify-center rounded-md border border-dashed border-[var(--border)] text-xs text-[var(--muted)]">
                  Loading QR…
                </div>
              )}
              <p className="max-w-[180px] break-all text-center text-[10px] text-[var(--muted)]">
                {posterUrl || '…'}
              </p>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
