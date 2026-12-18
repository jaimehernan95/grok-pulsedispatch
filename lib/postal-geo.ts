/**
 * Static Canadian FSA (Forward Sortation Area) geo table for PulseDispatch.
 * Used for region labeling, suggested demographics, map pins, and distance.
 * No Google API key required — optional Google Geocoding/Maps is documented in README.
 */

export type Settlement = 'urban' | 'suburban' | 'rural';

export interface PostalGeo {
  /** Display region for agents / UI */
  region: string;
  erWaitHrs: number;
  clinicGap: number;
  settlement: Settlement;
  /** Suggested form demographic for this area */
  suggestedDemographic: string;
  /** Approximate FSA / district centroid (WGS84) */
  lat: number;
  lng: number;
}

/** Default mobile unit depot (Toronto City Hall area) when no prior hub is set. */
export const DEFAULT_MOBILE_UNIT: { name: string; lat: number; lng: number } = {
  name: 'PulseDispatch Mobile Unit Base (Toronto)',
  lat: 43.6532,
  lng: -79.3832,
};

/** First-letter (postal district) fallbacks — Canada-wide. */
export const POSTAL_LETTER_MAP: Record<string, PostalGeo> = {
  M: {
    region: 'Toronto & GTA, ON',
    erWaitHrs: 5.4,
    clinicGap: 72,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.7,
    lng: -79.4,
  },
  K: {
    region: 'Ottawa & Eastern ON',
    erWaitHrs: 6.1,
    clinicGap: 78,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 45.42,
    lng: -75.7,
  },
  L: {
    region: 'Golden Horseshoe / Peel, ON',
    erWaitHrs: 5.8,
    clinicGap: 75,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.6,
    lng: -79.65,
  },
  N: {
    region: 'Southwestern Ontario',
    erWaitHrs: 4.9,
    clinicGap: 81,
    settlement: 'suburban',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 43.0,
    lng: -81.2,
  },
  P: {
    region: 'Northern Ontario',
    erWaitHrs: 6.5,
    clinicGap: 92,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 46.5,
    lng: -80.9,
  },
  H: {
    region: 'Montreal, QC',
    erWaitHrs: 6.8,
    clinicGap: 79,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 45.5,
    lng: -73.57,
  },
  G: {
    region: 'Quebec City & Eastern QC',
    erWaitHrs: 5.7,
    clinicGap: 83,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 46.81,
    lng: -71.21,
  },
  J: {
    region: 'Western / Southern QC',
    erWaitHrs: 5.9,
    clinicGap: 80,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 45.4,
    lng: -74.0,
  },
  V: {
    region: 'Vancouver & Lower Mainland, BC',
    erWaitHrs: 5.2,
    clinicGap: 74,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 49.28,
    lng: -123.12,
  },
  T: {
    region: 'Calgary / Edmonton, AB',
    erWaitHrs: 5.5,
    clinicGap: 76,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 51.05,
    lng: -114.07,
  },
  R: {
    region: 'Winnipeg & Manitoba',
    erWaitHrs: 6.3,
    clinicGap: 86,
    settlement: 'urban',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 49.9,
    lng: -97.14,
  },
  S: {
    region: 'Saskatchewan',
    erWaitHrs: 5.6,
    clinicGap: 88,
    settlement: 'suburban',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 52.13,
    lng: -106.67,
  },
  B: {
    region: 'Nova Scotia',
    erWaitHrs: 7.1,
    clinicGap: 89,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 44.65,
    lng: -63.57,
  },
  E: {
    region: 'New Brunswick',
    erWaitHrs: 6.9,
    clinicGap: 87,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 45.96,
    lng: -66.64,
  },
  A: {
    region: 'Newfoundland & Labrador',
    erWaitHrs: 6.4,
    clinicGap: 90,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 47.56,
    lng: -52.71,
  },
  C: {
    region: 'Prince Edward Island',
    erWaitHrs: 6.0,
    clinicGap: 85,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 46.24,
    lng: -63.13,
  },
  X: {
    region: 'Northwest Territories / Nunavut',
    erWaitHrs: 4.5,
    clinicGap: 96,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 62.45,
    lng: -114.37,
  },
  Y: {
    region: 'Yukon',
    erWaitHrs: 4.2,
    clinicGap: 94,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 60.72,
    lng: -135.05,
  },
};

/**
 * Local FSA table — Toronto/GTA + selected Ontario FSAs.
 * M9V (Etobicoke / Rexdale) is urban Toronto — never rural.
 */
export const FSA_GEO_MAP: Record<string, PostalGeo> = {
  // ——— Toronto core / downtown ———
  M5V: {
    region: 'Downtown Toronto (Entertainment District), ON',
    erWaitHrs: 5.4,
    clinicGap: 70,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.6426,
    lng: -79.3871,
  },
  M5A: {
    region: 'Downtown East / Corktown, Toronto, ON',
    erWaitHrs: 5.5,
    clinicGap: 71,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.6555,
    lng: -79.3626,
  },
  M5H: {
    region: 'Financial District, Toronto, ON',
    erWaitHrs: 5.3,
    clinicGap: 68,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.6501,
    lng: -79.3823,
  },
  M5B: {
    region: 'Downtown Toronto (Ryerson / Eaton Centre), ON',
    erWaitHrs: 5.4,
    clinicGap: 69,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.6572,
    lng: -79.3783,
  },
  M4Y: {
    region: 'Church–Wellesley, Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 71,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.6656,
    lng: -79.383,
  },
  M4W: {
    region: 'Rosedale / Summerhill, Toronto, ON',
    erWaitHrs: 5.2,
    clinicGap: 66,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6827,
    lng: -79.3733,
  },
  M6G: {
    region: 'Annex / Christie, Toronto, ON',
    erWaitHrs: 5.3,
    clinicGap: 70,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.6683,
    lng: -79.4205,
  },
  M6J: {
    region: 'West Queen West / Trinity–Bellwoods, Toronto, ON',
    erWaitHrs: 5.3,
    clinicGap: 71,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.6456,
    lng: -79.4145,
  },
  M6K: {
    region: 'Parkdale / Liberty Village, Toronto, ON',
    erWaitHrs: 5.5,
    clinicGap: 74,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.6383,
    lng: -79.4301,
  },

  // ——— Etobicoke (urban Toronto) — M9V bug fix ———
  M9V: {
    region: 'Etobicoke (Rexdale), Toronto & GTA, ON',
    erWaitHrs: 5.6,
    clinicGap: 76,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7395,
    lng: -79.5883,
  },
  M9A: {
    region: 'Etobicoke (Islington / Richview), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 73,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6679,
    lng: -79.5322,
  },
  M9B: {
    region: 'Etobicoke (Islington–City Centre West), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 73,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6505,
    lng: -79.5491,
  },
  M9C: {
    region: 'Etobicoke (Markland Wood / Eringate), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 72,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6435,
    lng: -79.5772,
  },
  M9P: {
    region: 'Etobicoke (Humber Heights), Toronto, ON',
    erWaitHrs: 5.5,
    clinicGap: 74,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.7061,
    lng: -79.5435,
  },
  M9R: {
    region: 'Etobicoke (Kingsview Village), Toronto, ON',
    erWaitHrs: 5.5,
    clinicGap: 75,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.6889,
    lng: -79.5547,
  },
  M9W: {
    region: 'Etobicoke (West Humber / Pearson), Toronto, ON',
    erWaitHrs: 5.6,
    clinicGap: 75,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7115,
    lng: -79.587,
  },
  M8V: {
    region: 'Etobicoke (Mimico / New Toronto), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 72,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6075,
    lng: -79.5013,
  },
  M8W: {
    region: 'Etobicoke (Alderwood / Long Branch), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 72,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6021,
    lng: -79.5432,
  },
  M8X: {
    region: 'Etobicoke (The Kingsway), Toronto, ON',
    erWaitHrs: 5.2,
    clinicGap: 68,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6536,
    lng: -79.5069,
  },
  M8Y: {
    region: 'Etobicoke (Sunnylea / Stonegate), Toronto, ON',
    erWaitHrs: 5.3,
    clinicGap: 70,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6325,
    lng: -79.4939,
  },
  M8Z: {
    region: 'Etobicoke (Islington South), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 71,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6285,
    lng: -79.526,
  },

  // ——— North York / Scarborough / East York ———
  M2N: {
    region: 'North York (Willowdale), Toronto, ON',
    erWaitHrs: 5.5,
    clinicGap: 74,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7701,
    lng: -79.413,
  },
  M3H: {
    region: 'North York (Bathurst Manor), Toronto, ON',
    erWaitHrs: 5.5,
    clinicGap: 73,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.7545,
    lng: -79.4425,
  },
  M3C: {
    region: 'Don Mills / Flemingdon Park, Toronto, ON',
    erWaitHrs: 5.6,
    clinicGap: 76,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7259,
    lng: -79.3409,
  },
  M1B: {
    region: 'Scarborough (Malvern / Rouge), Toronto, ON',
    erWaitHrs: 5.7,
    clinicGap: 78,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.8067,
    lng: -79.1948,
  },
  M1C: {
    region: 'Scarborough (Highland Creek / Rouge Hill), Toronto, ON',
    erWaitHrs: 5.6,
    clinicGap: 76,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.7845,
    lng: -79.1605,
  },
  M1K: {
    region: 'Scarborough (Kennedy Park / Ionview), Toronto, ON',
    erWaitHrs: 5.7,
    clinicGap: 77,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7275,
    lng: -79.262,
  },
  M4C: {
    region: 'East York (Woodbine Corridor), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 72,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.689,
    lng: -79.3112,
  },
  M4E: {
    region: 'The Beaches, Toronto, ON',
    erWaitHrs: 5.3,
    clinicGap: 70,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6764,
    lng: -79.2941,
  },
  M4J: {
    region: 'East York (Danforth East), Toronto, ON',
    erWaitHrs: 5.4,
    clinicGap: 72,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 43.6853,
    lng: -79.3381,
  },

  // ——— Peel / York / Halton (GTA) ———
  L5B: {
    region: 'Mississauga City Centre, ON',
    erWaitHrs: 5.8,
    clinicGap: 75,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.589,
    lng: -79.6441,
  },
  L4T: {
    region: 'Mississauga (Malton), ON',
    erWaitHrs: 5.9,
    clinicGap: 78,
    settlement: 'suburban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7125,
    lng: -79.645,
  },
  L5R: {
    region: 'Mississauga (Hurontario / Meadowvale), ON',
    erWaitHrs: 5.7,
    clinicGap: 74,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.6135,
    lng: -79.687,
  },
  L6Y: {
    region: 'Brampton (Bramalea South), ON',
    erWaitHrs: 5.9,
    clinicGap: 77,
    settlement: 'suburban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.6677,
    lng: -79.7395,
  },
  L6T: {
    region: 'Brampton (Bramalea), ON',
    erWaitHrs: 5.9,
    clinicGap: 77,
    settlement: 'suburban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.7155,
    lng: -79.715,
  },
  L3R: {
    region: 'Markham, ON',
    erWaitHrs: 5.6,
    clinicGap: 73,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.8561,
    lng: -79.337,
  },
  L4C: {
    region: 'Richmond Hill, ON',
    erWaitHrs: 5.6,
    clinicGap: 74,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.8828,
    lng: -79.4403,
  },
  L6A: {
    region: 'Vaughan (Maple), ON',
    erWaitHrs: 5.7,
    clinicGap: 74,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.859,
    lng: -79.5085,
  },
  L7R: {
    region: 'Burlington, ON',
    erWaitHrs: 5.5,
    clinicGap: 72,
    settlement: 'suburban',
    suggestedDemographic: 'General Community',
    lat: 43.3255,
    lng: -79.799,
  },
  L8P: {
    region: 'Hamilton (Downtown), ON',
    erWaitHrs: 6.0,
    clinicGap: 80,
    settlement: 'urban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 43.2557,
    lng: -79.8711,
  },

  // ——— Ottawa ———
  K1A: {
    region: 'Ottawa (Parliamentary Precinct), ON',
    erWaitHrs: 6.1,
    clinicGap: 78,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 45.4215,
    lng: -75.6972,
  },
  K1N: {
    region: 'Ottawa (ByWard Market / Lowertown), ON',
    erWaitHrs: 6.2,
    clinicGap: 79,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 45.4295,
    lng: -75.692,
  },
  K2P: {
    region: 'Ottawa (Centretown), ON',
    erWaitHrs: 6.1,
    clinicGap: 78,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 45.4155,
    lng: -75.6955,
  },
  K2B: {
    region: 'Ottawa (Bayshore / Britannia), ON',
    erWaitHrs: 6.0,
    clinicGap: 77,
    settlement: 'suburban',
    suggestedDemographic: 'Newcomers & Low-Income',
    lat: 45.36,
    lng: -75.8,
  },

  // ——— Southwestern Ontario ———
  N2G: {
    region: 'Kitchener (Downtown), ON',
    erWaitHrs: 4.9,
    clinicGap: 81,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.4516,
    lng: -80.4925,
  },
  N2L: {
    region: 'Waterloo, ON',
    erWaitHrs: 4.8,
    clinicGap: 79,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 43.4643,
    lng: -80.5204,
  },
  N6A: {
    region: 'London (Downtown), ON',
    erWaitHrs: 5.1,
    clinicGap: 80,
    settlement: 'urban',
    suggestedDemographic: 'Students & Young Adults',
    lat: 42.9849,
    lng: -81.2453,
  },
  N8X: {
    region: 'Windsor, ON',
    erWaitHrs: 5.3,
    clinicGap: 82,
    settlement: 'urban',
    suggestedDemographic: 'General Community',
    lat: 42.3149,
    lng: -83.0364,
  },

  // ——— Northern Ontario (appropriately rural / remote) ———
  P3A: {
    region: 'Greater Sudbury, Northern Ontario',
    erWaitHrs: 6.5,
    clinicGap: 92,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 46.5221,
    lng: -80.953,
  },
  P7A: {
    region: 'Thunder Bay, Northern Ontario',
    erWaitHrs: 6.3,
    clinicGap: 90,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 48.4284,
    lng: -89.2197,
  },
  P0V: {
    region: 'Far North Ontario (remote communities)',
    erWaitHrs: 7.0,
    clinicGap: 96,
    settlement: 'rural',
    suggestedDemographic: 'Seniors & Rural Families',
    lat: 52.9,
    lng: -88.0,
  },
};

const CANADA_FALLBACK: PostalGeo = {
  region: 'Canada (General)',
  erWaitHrs: 5.5,
  clinicGap: 75,
  settlement: 'suburban',
  suggestedDemographic: 'General Community',
  lat: 45.42,
  lng: -75.7,
};

export function normalizePostalCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^\d{5}$/.test(clean)) return clean; // US ZIP
  const ca = clean.slice(0, 6);
  if (ca.length === 6) return `${ca.slice(0, 3)} ${ca.slice(3)}`;
  return ca || 'M5V 2T6';
}

/** Extract FSA (first 3 chars) for Canadian codes; empty for US ZIP. */
export function extractFsa(postalCode: string): string {
  const normalized = normalizePostalCode(postalCode);
  if (/^\d{5}$/.test(normalized)) return '';
  return normalized.replace(/\s/g, '').slice(0, 3);
}

export function lookupPostalGeo(postalCode: string): PostalGeo & { fsa: string; matched: 'fsa' | 'letter' | 'fallback' } {
  const normalized = normalizePostalCode(postalCode);
  const fsa = extractFsa(normalized);

  if (fsa && FSA_GEO_MAP[fsa]) {
    return { ...FSA_GEO_MAP[fsa], fsa, matched: 'fsa' };
  }

  const letter = (normalized[0] || 'M').toUpperCase();
  if (POSTAL_LETTER_MAP[letter]) {
    return { ...POSTAL_LETTER_MAP[letter], fsa: fsa || letter, matched: 'letter' };
  }

  return { ...CANADA_FALLBACK, fsa: fsa || letter, matched: 'fallback' };
}

/** Suggest demographic for a postal code; never suggest rural for urban FSAs. */
export function suggestDemographic(postalCode: string): string {
  const geo = lookupPostalGeo(postalCode);
  if (geo.settlement === 'urban' && /rural/i.test(geo.suggestedDemographic)) {
    return 'General Community';
  }
  return geo.suggestedDemographic;
}

/**
 * If the form still has a rural-flavored demographic but the FSA is urban/suburban,
 * return a corrected label for agent-facing copy (does not change scoring inputs by itself).
 */
export function alignDemographicForRegion(postalCode: string, demographic: string): string {
  const geo = lookupPostalGeo(postalCode);
  const isRuralLabel = /rural/i.test(demographic);
  if (isRuralLabel && geo.settlement === 'urban') {
    return geo.suggestedDemographic;
  }
  if (isRuralLabel && geo.settlement === 'suburban' && !/rural/i.test(geo.suggestedDemographic)) {
    return geo.suggestedDemographic;
  }
  return demographic;
}

export function settlementLabel(settlement: Settlement): string {
  if (settlement === 'urban') return 'urban';
  if (settlement === 'suburban') return 'suburban / mid-size';
  return 'rural / remote';
}

/** Haversine distance in kilometres. */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km)) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** OpenStreetMap embed URL centered on a point (no API key). */
export function osmEmbedUrl(lat: number, lng: number, delta = 0.04): string {
  const minLng = lng - delta;
  const minLat = lat - delta;
  const maxLng = lng + delta;
  const maxLat = lat + delta;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${lat}%2C${lng}`;
}

export function osmBrowseUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=13/${lat}/${lng}`;
}
