'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Copy,
  Cpu,
  FileImage,
  Link2,
  Mail,
  MapPin,
  Package,
  Plus,
  Printer,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import PostalAreaMap from '@/components/PostalAreaMap';
import type { DispatchRecord } from '@/lib/dispatch-types';
import {
  generateOutreachPackets,
  OUTREACH_STEP_LABELS,
  type OutreachPacket,
  type OutreachPipelineStep,
} from '@/lib/outreach';
import {
  buildAnnouncement,
  buildShareSnippet,
  isUrgentRedirect,
  posterQrUrl,
} from '@/lib/poster';
import {
  alignDemographicForRegion,
  extractFsa,
  lookupPostalGeo,
  suggestDemographic,
} from '@/lib/postal-geo';

type Section = 'overview' | 'districts' | 'schedule' | 'ops';

interface AgentTrace {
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

const PRESETS = [
  {
    label: 'Northern ON - Seniors Weekend',
    postalCode: 'P3A 1C4',
    demographic: 'Seniors & Rural Families',
    timeWindow: 'Weekend (Sat-Sun)',
    needDescription: 'Blood pressure check, prescription renewal, mild cough',
  },
  {
    label: 'Toronto - Student After-Hours',
    postalCode: 'M5V 2T6',
    demographic: 'Students & Young Adults',
    timeWindow: 'After-Hours (6 PM - 11 PM)',
    needDescription: 'High fever, sore throat, earache (no walk-in clinics open)',
  },
  {
    label: 'Etobicoke - Urban Newcomers',
    postalCode: 'M9V 4H3',
    demographic: 'Newcomers & Low-Income',
    timeWindow: 'After-Hours (6 PM - 11 PM)',
    needDescription: 'Fever, sore throat, prescription renewal (no walk-in open)',
  },
  {
    label: 'USA - Rural TX Weekend',
    postalCode: '78040',
    demographic: 'Seniors & Rural Families',
    timeWindow: 'Weekend (Sat-Sun)',
    needDescription: 'Diabetes checkup, blood pressure refill, minor wound care',
  },
  {
    label: 'Safety Test - Red-Flag ER Redirect',
    postalCode: 'B3H 4R2',
    demographic: 'General Community',
    timeWindow: 'After-Hours (6 PM - 11 PM)',
    needDescription: 'Sudden chest pain and shortness of breath',
  },
];

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'districts', label: 'Districts' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'ops', label: 'Ops Log' },
];

function statusTone(status: string) {
  if (status === 'URGENT_ER_REDIRECT') {
    return 'bg-red-50 text-[var(--status-er)] ring-1 ring-red-200';
  }
  if (status === 'TELEHEALTH_PLUS_MOBILE') {
    return 'bg-amber-50 text-[var(--status-pending)] ring-1 ring-amber-200';
  }
  return 'bg-emerald-50 text-[var(--status-ok)] ring-1 ring-emerald-200';
}

function statusLabel(status: string) {
  if (status === 'URGENT_ER_REDIRECT') return 'Safety redirect';
  if (status === 'TELEHEALTH_PLUS_MOBILE') return 'Pending triage';
  return 'Scheduled';
}

export default function Home() {
  const [postalCode, setPostalCode] = useState('M5V 2T6');
  const [demographic, setDemographic] = useState('Students & Young Adults');
  const [timeWindow, setTimeWindow] = useState('After-Hours (6 PM – 11 PM)');
  const [needDescription, setNeedDescription] = useState(
    'Fever, sore throat, and minor ankle sprain after campus hours'
  );
  const [loading, setLoading] = useState(false);
  const [trace, setTrace] = useState<AgentTrace | null>(null);
  const [records, setRecords] = useState<DispatchRecord[]>([]);
  const [dbSource, setDbSource] = useState<'supabase' | 'memory'>('memory');
  const [section, setSection] = useState<Section>('overview');
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');
  const [posterPreview, setPosterPreview] = useState<DispatchRecord | null>(null);
  const [posterCopied, setPosterCopied] = useState<'announcement' | 'snippet' | null>(null);
  const [packets, setPackets] = useState<OutreachPacket[]>([]);
  const [pipelineStep, setPipelineStep] = useState<OutreachPipelineStep>('idle');
  const [preparingPackets, setPreparingPackets] = useState(false);
  const [packetCopiedId, setPacketCopiedId] = useState<string | null>(null);
  const viewPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function selectSection(next: Section, opts?: { scroll?: boolean }) {
    setSection(next);
    if (opts?.scroll === false) return;
    // Scroll after React commits the swapped panel (avoid mount-time scroll / Strict Mode double-effect).
    window.setTimeout(() => {
      (viewPanelRef.current ?? document.getElementById('view-panel'))?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 0);
  }

  async function fetchRecords() {
    try {
      const res = await fetch('/api/dispatch');
      const data = await res.json();
      if (data.records) setRecords(data.records);
      if (data.source) setDbSource(data.source);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchRecords();
  }, []);

  const kpis = useMemo(() => {
    const scheduled = records.filter(
      (r) =>
        r.triage_status === 'MOBILE_CLINIC_DISPATCH' ||
        r.triage_status === 'TELEHEALTH_PLUS_MOBILE'
    ).length;
    const safetyRedirects = records.filter(
      (r) => r.triage_status === 'URGENT_ER_REDIRECT'
    ).length;
    const pendingTriage = records.filter(
      (r) => r.triage_status === 'TELEHEALTH_PLUS_MOBILE'
    ).length;
    const packetsAwaiting = packets.filter((p) => p.draftStatus === 'ready').length;
    const awaitingApproval = pendingTriage + packetsAwaiting;
    return { scheduled, safetyRedirects, awaitingApproval, packetsAwaiting };
  }, [records, packets]);

  const districts = useMemo(() => {
    const map = new Map<
      string,
      {
        region: string;
        postalCodes: Set<string>;
        count: number;
        statuses: string[];
        posterRecord: DispatchRecord;
      }
    >();
    for (const rec of records) {
      const key = rec.region_name;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          region: key,
          postalCodes: new Set([rec.postal_code]),
          count: 1,
          statuses: [rec.triage_status],
          posterRecord: rec,
        });
        continue;
      }
      existing.postalCodes.add(rec.postal_code);
      existing.count += 1;
      existing.statuses.push(rec.triage_status);
      if (rec.priority_score > existing.posterRecord.priority_score) {
        existing.posterRecord = rec;
      }
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [records]);

  /** Prior scheduled hub for distance — most recent non-ER dispatch, else default base. */
  const priorHub = useMemo(() => {
    const scheduled = records.find(
      (r) =>
        r.triage_status === 'MOBILE_CLINIC_DISPATCH' ||
        r.triage_status === 'TELEHEALTH_PLUS_MOBILE'
    );
    if (!scheduled) return null;
    const geo = lookupPostalGeo(scheduled.postal_code);
    return {
      name: `Prior hub ${scheduled.postal_code} (${geo.region})`,
      lat: geo.lat,
      lng: geo.lng,
    };
  }, [records]);

  function applyPostalCode(next: string) {
    const prevFsa = extractFsa(postalCode);
    setPostalCode(next);
    const nextFsa = extractFsa(next);
    if (nextFsa && nextFsa !== prevFsa) {
      setDemographic(suggestDemographic(next));
    }
  }

  function openPosterPreview(rec: DispatchRecord) {
    setPosterPreview(rec);
  }

  async function sleep(ms: number) {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function prepareCommunityPackets() {
    if (preparingPackets || records.length === 0) return;
    setPreparingPackets(true);
    selectSection('ops');
    setPipelineStep('reading_schedule');
    await sleep(350);
    setPipelineStep('generating');
    await sleep(400);

    let nextPackets: OutreachPacket[] = [];
    try {
      const res = await fetch('/api/outreach/generate', { method: 'POST' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.packets)) {
        nextPackets = data.packets as OutreachPacket[];
      } else {
        nextPackets = generateOutreachPackets(records).packets;
      }
    } catch {
      nextPackets = generateOutreachPackets(records).packets;
    }

    // Preserve on-screen approvals across regenerate
    setPackets((prev) => {
      const approvedIds = new Set(
        prev.filter((p) => p.draftStatus === 'approved').map((p) => p.recordId)
      );
      return nextPackets.map((p) =>
        approvedIds.has(p.recordId) && p.draftStatus !== 'blocked'
          ? { ...p, draftStatus: 'approved' as const }
          : p
      );
    });

    setPipelineStep('safety_flags');
    await sleep(350);
    setPipelineStep('ready_for_approval');
    setPreparingPackets(false);
  }

  function approvePacket(packetId: string) {
    setPackets((prev) =>
      prev.map((p) =>
        p.id === packetId && p.draftStatus === 'ready'
          ? { ...p, draftStatus: 'approved' }
          : p
      )
    );
  }

  async function copyPacketAnnouncement(packet: OutreachPacket) {
    try {
      await navigator.clipboard?.writeText(packet.announcement);
      setPacketCopiedId(packet.id);
      setTimeout(() => setPacketCopiedId(null), 1800);
    } catch {
      // ignore
    }
  }

  async function copyPosterText(kind: 'announcement' | 'snippet') {
    if (!posterPreview || !origin) return;
    const posterUrl = `${origin}/poster/${posterPreview.id}`;
    const text =
      kind === 'announcement'
        ? buildAnnouncement(posterPreview)
        : buildShareSnippet(posterPreview, posterUrl);
    try {
      await navigator.clipboard?.writeText(text);
      setPosterCopied(kind);
      setTimeout(() => setPosterCopied(null), 1800);
    } catch {
      // ignore
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    selectSection('overview');
    const alignedDemographic = alignDemographicForRegion(postalCode, demographic);
    if (alignedDemographic !== demographic) {
      setDemographic(alignedDemographic);
    }
    try {
      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postalCode,
          demographic: alignedDemographic,
          timeWindow,
          needDescription,
        }),
      });
      const data = await res.json();
      if (data.trace) setTrace(data.trace);
      await fetchRecords();
    } finally {
      setLoading(false);
    }
  }

  function focusIntake() {
    selectSection('overview', { scroll: false });
    requestAnimationFrame(() => {
      document.getElementById('intake-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  async function copyLink() {
    if (!origin) return;
    try {
      await navigator.clipboard?.writeText(origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  const shareText = encodeURIComponent(
    'PulseDispatch — mobile clinic dispatch for underserved, after-hours, and affordable care'
  );
  const shareUrl = encodeURIComponent(origin || '');
  const qrSrc = origin
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(origin)}`
    : '';

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--text)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
              <Truck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-[family-name:var(--font-fraunces)] text-base font-semibold tracking-tight text-[var(--text)]">
                PulseDispatch
              </p>
              <p className="hidden truncate text-[11px] text-[var(--muted)] sm:block">
                Underserved · after-hours · affordable care
              </p>
            </div>
          </div>

          <nav
            className="mx-auto hidden items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--canvas)] p-1 md:flex"
            aria-label="Dashboard views"
          >
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSection(s.id)}
                aria-current={section === s.id ? 'page' : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  section === s.id
                    ? 'bg-white text-[var(--primary)] shadow-sm ring-1 ring-[var(--border)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--canvas)]"
            >
              <Share2 className="h-4 w-4 text-[var(--primary)]" />
              <span className="hidden sm:inline">Share</span>
            </button>
            <button
              type="button"
              onClick={focusIntake}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Request</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 md:pb-8">
        <div className="mb-6">
          <h1 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            Mobile clinic dispatch for communities that wait too long
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--muted)] sm:text-base">
            PulseDispatch routes underserved, after-hours, and affordable-care needs to mobile
            clinic stops — and safely redirects true emergencies to 911 / ER.
          </p>
        </div>

        {/* KPI row from real dispatch counts */}
        <section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Scheduled stops
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--status-ok)]">{kpis.scheduled}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Safety redirects
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--status-er)]">
              {kpis.safetyRedirects}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Awaiting approval
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--status-pending)]">
              {kpis.awaitingApproval}
            </p>
            {kpis.packetsAwaiting > 0 ? (
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                {kpis.packetsAwaiting} packet{kpis.packetsAwaiting === 1 ? '' : 's'} ready
              </p>
            ) : null}
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Data store
            </p>
            <p className="mt-2 inline-flex rounded-md bg-[var(--canvas)] px-2.5 py-1 text-sm font-semibold text-[var(--primary)] ring-1 ring-[var(--border)]">
              {dbSource === 'supabase' ? 'Supabase' : 'Demo store'}
            </p>
          </div>
        </section>

        <div id="view-panel" ref={viewPanelRef} className="scroll-mt-20">
        {section === 'overview' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section
              id="intake-form"
              className="rounded-xl border border-[var(--border)] bg-white p-5 shadow-sm lg:col-span-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <MapPin className="h-4 w-4 text-[var(--primary)]" />
                  Request mobile clinic stop
                </h2>
              </div>

              <div className="mb-5">
                <p className="mb-2 text-xs font-medium text-[var(--muted)]">Quick scenarios</p>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setPostalCode(p.postalCode);
                        setDemographic(p.demographic);
                        setTimeWindow(p.timeWindow);
                        setNeedDescription(p.needDescription);
                      }}
                      className="rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-2.5 py-1 text-xs text-[var(--text)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Postal / ZIP code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => applyPostalCode(e.target.value)}
                    placeholder="e.g. M5V 2T6 or M9V 4H3"
                    required
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm uppercase text-[var(--text)] placeholder:text-slate-400 focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    Changing FSA updates the suggested demographic (urban GTA is never labeled
                    rural).
                  </p>
                </div>

                <PostalAreaMap postalCode={postalCode} fromHub={priorHub} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Demographic group
                    </label>
                    <select
                      value={demographic}
                      onChange={(e) => setDemographic(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm focus:border-[var(--primary)] focus:outline-none"
                    >
                      <option>Students &amp; Young Adults</option>
                      <option>Seniors &amp; Rural Families</option>
                      <option>Newcomers &amp; Low-Income</option>
                      <option>General Community</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Time window
                    </label>
                    <select
                      value={timeWindow}
                      onChange={(e) => setTimeWindow(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm focus:border-[var(--primary)] focus:outline-none"
                    >
                      <option>After-Hours (6 PM – 11 PM)</option>
                      <option>Weekend (Sat–Sun)</option>
                      <option>Weekday Daytime</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Health need / minor emergency
                  </label>
                  <textarea
                    rows={3}
                    value={needDescription}
                    onChange={(e) => setNeedDescription(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {loading ? 'Scheduling mobile clinic…' : 'Schedule mobile clinic'}
                </button>
              </form>
            </section>

            <section className="space-y-4 lg:col-span-7">
              {!trace ? (
                <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-white p-8 text-center">
                  <Cpu className="mb-3 h-10 w-10 text-slate-300" />
                  <h3 className="text-base font-semibold text-[var(--text)]">
                    3-agent dispatch pipeline ready
                  </h3>
                  <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
                    Enter a postal code and need on the left to watch the{' '}
                    <strong className="text-[var(--text)]">Coordinator</strong>,{' '}
                    <strong className="text-[var(--text)]">Orchestrator</strong>, and{' '}
                    <strong className="text-[var(--text)]">Reviser</strong> schedule a mobile clinic
                    stop.
                  </p>
                </div>
              ) : (
                <>
                  <div
                    className={`rounded-xl border p-5 ${
                      trace.triageStatus === 'URGENT_ER_REDIRECT'
                        ? 'border-red-200 bg-red-50'
                        : 'border-emerald-200 bg-emerald-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {trace.triageStatus === 'URGENT_ER_REDIRECT' ? (
                          <AlertTriangle className="h-5 w-5 text-[var(--status-er)]" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-[var(--status-ok)]" />
                        )}
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                            {trace.regionName} • {trace.erPressure}
                          </p>
                          <h3 className="text-base font-bold text-[var(--text)]">
                            {trace.scheduledSlot}
                          </h3>
                        </div>
                      </div>
                      <div className="rounded-lg bg-white px-3.5 py-2 text-right ring-1 ring-[var(--border)]">
                        <p className="text-[11px] text-[var(--muted)]">Priority score</p>
                        <p className="text-lg font-bold text-[var(--primary)]">
                          {trace.priorityScore}/100
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-white p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700">
                      <Activity className="h-4 w-4" />
                      1. Coordinator agent (postal code &amp; gap analysis)
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--text)]">
                      {trace.coordinatorNotes}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-white p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--status-pending)]">
                      <CalendarClock className="h-4 w-4" />
                      2. Orchestrator agent (mobile unit &amp; schedule)
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--text)]">
                      {trace.orchestratorPlan}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-white p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--status-ok)]">
                      <ShieldCheck className="h-4 w-4" />
                      3. Reviser agent (clinical safety &amp; equity audit)
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--text)]">
                      {trace.reviserVerdict}
                    </p>
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {section === 'districts' && (
          <section className="rounded-xl border border-[var(--border)] bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-semibold">Service districts</h2>
            <p className="mb-5 text-sm text-[var(--muted)]">
              Regions covered by current dispatch records ({districts.length} districts).
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {districts.map((d) => (
                <div
                  key={d.region}
                  className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4"
                >
                  <p className="font-semibold text-[var(--text)]">{d.region}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {d.count} request{d.count === 1 ? '' : 's'} ·{' '}
                    {Array.from(d.postalCodes).slice(0, 3).join(', ')}
                    {d.postalCodes.size > 3 ? '…' : ''}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {[...new Set(d.statuses)].map((status) => (
                      <span
                        key={status}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusTone(status)}`}
                      >
                        {statusLabel(status)}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openPosterPreview(d.posterRecord)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--primary)] hover:border-[var(--primary)]"
                  >
                    <FileImage className="h-3.5 w-3.5" />
                    Generate Poster
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {section === 'schedule' && (
          <section className="rounded-xl border border-[var(--border)] bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-semibold">Scheduled mobile clinic stops</h2>
            <p className="mb-5 text-sm text-[var(--muted)]">
              Slots from live dispatch records — no invented calendar dates.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--muted)]">
                    <th className="pb-2 pr-3 font-medium">Postal</th>
                    <th className="pb-2 pr-3 font-medium">Region</th>
                    <th className="pb-2 pr-3 font-medium">Scheduled slot</th>
                    <th className="pb-2 pr-3 font-medium">Status</th>
                    <th className="pb-2 pr-3 font-medium">Priority</th>
                    <th className="pb-2 font-medium">Flyer</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="py-3 pr-3 font-semibold">{rec.postal_code}</td>
                      <td className="py-3 pr-3 text-[var(--muted)]">{rec.region_name}</td>
                      <td className="py-3 pr-3">{rec.scheduled_slot}</td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${statusTone(rec.triage_status)}`}
                        >
                          {statusLabel(rec.triage_status)}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-medium">{rec.priority_score}</td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => openPosterPreview(rec)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-white px-2 py-1 text-[11px] font-semibold text-[var(--primary)] hover:border-[var(--primary)]"
                        >
                          <FileImage className="h-3 w-3" />
                          Generate Poster
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {section === 'ops' && (
          <div className="space-y-6">
            <section className="rounded-xl border border-[var(--border)] bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <Package className="h-4 w-4 text-[var(--primary)]" />
                    <h2 className="text-base font-semibold">Outreach outbox</h2>
                  </div>
                  <p className="max-w-xl text-sm text-[var(--muted)]">
                    Prepare community packets from upcoming / verified stops. Approval only updates
                    draft status on this screen — human gate before any distribution.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={prepareCommunityPackets}
                  disabled={preparingPackets || records.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {preparingPackets ? 'Preparing…' : 'Prepare community packets'}
                </button>
              </div>

              <ol className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    'reading_schedule',
                    'generating',
                    'safety_flags',
                    'ready_for_approval',
                  ] as OutreachPipelineStep[]
                ).map((step, index, all) => {
                  const currentIndex = all.indexOf(pipelineStep);
                  const active = pipelineStep === step;
                  const done = currentIndex > index;
                  return (
                    <li
                      key={step}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                        active
                          ? 'border-[var(--primary)] bg-teal-50 text-[var(--primary)]'
                          : done
                            ? 'border-emerald-200 bg-emerald-50 text-[var(--status-ok)]'
                            : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--muted)]'
                      }`}
                    >
                      {OUTREACH_STEP_LABELS[step]}
                    </li>
                  );
                })}
              </ol>

              {packets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--canvas)] px-4 py-8 text-center">
                  <ClipboardList className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-[var(--text)]">No packets yet</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Run Prepare community packets to build announcement + hub lists from the current
                    schedule ({dbSource === 'supabase' ? 'Supabase' : 'Demo store'}).
                  </p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {packets.map((packet) => {
                    const blocked = packet.draftStatus === 'blocked';
                    const approved = packet.draftStatus === 'approved';
                    return (
                      <li
                        key={packet.id}
                        className={`rounded-xl border p-4 ${
                          blocked
                            ? 'border-red-200 bg-red-50'
                            : approved
                              ? 'border-emerald-200 bg-emerald-50'
                              : 'border-[var(--border)] bg-[var(--canvas)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text)]">
                              {packet.postalCode} · {packet.regionName}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--primary)]">
                              {packet.scheduledSlot}
                            </p>
                            <a
                              href={packet.posterPath}
                              className="mt-1 inline-flex text-xs font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                            >
                              Poster link: {packet.posterPath}
                            </a>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              blocked
                                ? 'bg-white text-[var(--status-er)] ring-1 ring-red-200'
                                : approved
                                  ? 'bg-white text-[var(--status-ok)] ring-1 ring-emerald-200'
                                  : 'bg-white text-[var(--status-pending)] ring-1 ring-amber-200'
                            }`}
                          >
                            {blocked
                              ? 'Blocked — safety flag'
                              : approved
                                ? 'Approved for distribution'
                                : 'Ready for approval'}
                          </span>
                        </div>

                        {blocked && packet.safetyFlag ? (
                          <div className="mt-3 flex gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs text-[var(--status-er)]">
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                            <p>{packet.safetyFlag}</p>
                          </div>
                        ) : null}

                        {!blocked ? (
                          <>
                            <div className="mt-3">
                              <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                                Announcement
                              </p>
                              <pre className="whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs leading-relaxed text-[var(--text)]">
                                {packet.announcement}
                              </pre>
                            </div>
                            <div className="mt-3">
                              <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                                Hub list
                              </p>
                              <ul className="space-y-1 text-xs text-[var(--text)]">
                                {packet.hubs.map((hub) => (
                                  <li key={hub} className="flex items-center gap-1.5">
                                    <MapPin className="h-3 w-3 text-[var(--primary)]" />
                                    {hub}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => copyPacketAnnouncement(packet)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]"
                              >
                                {packetCopiedId === packet.id ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {packetCopiedId === packet.id ? 'Copied' : 'Copy announcement'}
                              </button>
                              <button
                                type="button"
                                onClick={() => approvePacket(packet.id)}
                                disabled={approved}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--primary-hover)] disabled:opacity-60"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {approved ? 'Approved' : 'Approve for distribution'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <p className="mt-3 text-xs text-[var(--muted)]">
                            Use Generate Poster on this stop for a 911 / ER safety notice — never a
                            clinic invite flyer.
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-[var(--border)] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[var(--primary)]" />
                <h2 className="text-base font-semibold">Dispatch activity trail</h2>
              </div>
              <ul className="space-y-3">
                {records.map((rec) => (
                  <li
                    key={rec.id}
                    className="flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--text)]">
                        {rec.postal_code} · {rec.region_name}
                      </p>
                      <p className="line-clamp-1 text-xs text-[var(--muted)]">
                        {rec.need_description}
                      </p>
                    </div>
                    <span
                      className={`mt-1 w-fit rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:mt-0 ${statusTone(rec.triage_status)}`}
                    >
                      {statusLabel(rec.triage_status)} · {rec.priority_score}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {section === 'overview' && (
          <section className="mt-8 rounded-xl border border-[var(--border)] bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold">Recent dispatch board</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {records.slice(0, 6).map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold ring-1 ring-[var(--border)]">
                      {rec.postal_code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusTone(rec.triage_status)}`}
                    >
                      {statusLabel(rec.triage_status)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[var(--text)]">{rec.region_name}</p>
                  <p className="mt-1 text-xs text-[var(--primary)]">{rec.scheduled_slot}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-[var(--muted)]">
                    {rec.need_description}
                  </p>
                  <button
                    type="button"
                    onClick={() => openPosterPreview(rec)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--primary)] hover:border-[var(--primary)]"
                  >
                    <FileImage className="h-3.5 w-3.5" />
                    Generate Poster
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
        </div>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Dashboard views"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-4">
          {SECTIONS.map((s) => {
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSection(s.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 py-2 text-center text-[11px] font-semibold leading-tight transition sm:text-xs ${
                  active
                    ? 'bg-teal-50 text-[var(--primary)]'
                    : 'text-[var(--muted)] active:bg-[var(--canvas)]'
                }`}
              >
                <span
                  className={`h-1 w-8 rounded-full ${
                    active ? 'bg-[var(--primary)]' : 'bg-transparent'
                  }`}
                  aria-hidden
                />
                {s.label}
              </button>
            );
          })}
        </div>
      </nav>

      {posterPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="poster-preview-title"
          onClick={() => setPosterPreview(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border)] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="poster-preview-title"
                  className="text-lg font-semibold text-[var(--text)]"
                >
                  {isUrgentRedirect(posterPreview.triage_status)
                    ? 'Safety notice preview'
                    : 'Flyer preview'}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Content from dispatch record only — opens print-ready `/poster/[id]`.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPosterPreview(null)}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--canvas)]"
                aria-label="Close poster preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                isUrgentRedirect(posterPreview.triage_status)
                  ? 'border-red-200 bg-red-50'
                  : 'border-[var(--border)] bg-[var(--canvas)]'
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                {posterPreview.postal_code} · {posterPreview.region_name}
              </p>
              <p
                className={`mt-2 text-base font-semibold ${
                  isUrgentRedirect(posterPreview.triage_status)
                    ? 'text-[var(--status-er)]'
                    : 'text-[var(--text)]'
                }`}
              >
                {isUrgentRedirect(posterPreview.triage_status)
                  ? 'Call 911 / nearest ER — not a clinic invite'
                  : 'Mobile clinic stop'}
              </p>
              <p className="mt-2 text-sm text-[var(--primary)]">{posterPreview.scheduled_slot}</p>
              <p className="mt-2 text-sm text-[var(--muted)]">{posterPreview.need_description}</p>
              <p className="mt-3 text-xs text-[var(--status-er)]">
                911 safety line: emergencies → call 911 / ER. Do not wait for outreach.
              </p>
            </div>

            <div className="mt-4 flex flex-col items-center gap-2">
              {origin ? (
                <img
                  src={posterQrUrl(`${origin}/poster/${posterPreview.id}`, 160)}
                  alt="QR to poster URL"
                  width={160}
                  height={160}
                  className="rounded-lg border border-[var(--border)] bg-white p-1"
                />
              ) : null}
              <p className="break-all text-center text-[11px] text-[var(--muted)]">
                {origin ? `${origin}/poster/${posterPreview.id}` : ''}
              </p>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => copyPosterText('announcement')}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2.5 text-sm font-medium hover:bg-white"
              >
                {posterCopied === 'announcement' ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {posterCopied === 'announcement' ? 'Copied' : 'Copy announcement'}
              </button>
              <button
                type="button"
                onClick={() => copyPosterText('snippet')}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2.5 text-sm font-medium hover:bg-white"
              >
                {posterCopied === 'snippet' ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" />
                ) : (
                  <Share2 className="h-4 w-4" />
                )}
                {posterCopied === 'snippet' ? 'Copied' : 'Copy share snippet'}
              </button>
              <a
                href={`/poster/${posterPreview.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] sm:col-span-2"
              >
                <Printer className="h-4 w-4" />
                Open print-ready poster
              </a>
            </div>
          </div>
        </div>
      )}

      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-title"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="share-title" className="text-lg font-semibold text-[var(--text)]">
                  Share PulseDispatch
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  QR encodes this deployment&apos;s origin — not a hardcoded host.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--canvas)]"
                aria-label="Close share modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-4">
              {qrSrc ? (
                <img
                  src={qrSrc}
                  alt="QR code linking to this PulseDispatch origin"
                  width={240}
                  height={240}
                  className="rounded-lg border border-[var(--border)] bg-white p-2"
                />
              ) : (
                <div className="flex h-[240px] w-[240px] items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
                  Loading QR…
                </div>
              )}
              <p className="break-all text-center text-xs text-[var(--muted)]">{origin}</p>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2.5 text-sm font-medium hover:bg-white"
              >
                {copied ? <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <a
                href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2.5 text-sm font-medium hover:bg-white"
              >
                <Link2 className="h-4 w-4" />
                Share on X
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2.5 text-sm font-medium hover:bg-white"
              >
                <Share2 className="h-4 w-4" />
                LinkedIn
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent('PulseDispatch')}&body=${shareText}%20${shareUrl}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2.5 text-sm font-medium hover:bg-white"
              >
                <Mail className="h-4 w-4" />
                Email
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
