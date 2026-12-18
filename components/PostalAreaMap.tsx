'use client';

import { MapPin, Navigation, Truck } from 'lucide-react';
import {
  DEFAULT_MOBILE_UNIT,
  distanceKm,
  formatDistanceKm,
  lookupPostalGeo,
  osmBrowseUrl,
  osmEmbedUrl,
  settlementLabel,
  type PostalGeo,
} from '@/lib/postal-geo';

export interface HubPoint {
  name: string;
  lat: number;
  lng: number;
}

interface PostalAreaMapProps {
  postalCode: string;
  /** Prior scheduled hub, if any; otherwise default mobile unit base. */
  fromHub?: HubPoint | null;
}

function geoReady(postalCode: string): boolean {
  const clean = postalCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.length >= 3;
}

export default function PostalAreaMap({ postalCode, fromHub }: PostalAreaMapProps) {
  if (!geoReady(postalCode)) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--canvas)] p-4 text-sm text-[var(--muted)]">
        Enter a Canadian postal code (FSA) to preview the stop area on the map.
      </div>
    );
  }

  const geo: PostalGeo & { fsa: string; matched: string } = lookupPostalGeo(postalCode);
  const origin = fromHub ?? DEFAULT_MOBILE_UNIT;
  const km = distanceKm(origin, { lat: geo.lat, lng: geo.lng });
  const embed = osmEmbedUrl(geo.lat, geo.lng);
  const browse = osmBrowseUrl(geo.lat, geo.lng);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <MapPin className="h-3.5 w-3.5" />
            Stop area map
          </p>
          <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{geo.region}</p>
          <p className="text-xs text-[var(--muted)]">
            FSA {geo.fsa} · {settlementLabel(geo.settlement)}
            {geo.matched === 'letter' ? ' · district-level pin' : ''}
          </p>
        </div>
        <div className="rounded-lg bg-[var(--canvas)] px-3 py-2 text-right ring-1 ring-[var(--border)]">
          <p className="flex items-center justify-end gap-1 text-[11px] text-[var(--muted)]">
            <Navigation className="h-3 w-3" />
            Approx. distance
          </p>
          <p className="text-lg font-bold text-[var(--primary)]">{formatDistanceKm(km)}</p>
        </div>
      </div>

      <div className="relative aspect-[16/10] w-full bg-slate-100 sm:aspect-[2/1]">
        <iframe
          title={`Map of ${geo.region}`}
          src={embed}
          className="absolute inset-0 h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-[var(--muted)]">
        <p className="flex items-center gap-1.5">
          <Truck className="h-3.5 w-3.5 text-[var(--primary)]" />
          From {origin.name}
        </p>
        <a
          href={browse}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
        >
          Open in OpenStreetMap
        </a>
      </div>
    </div>
  );
}
