import type { Doctor, Facility, FacilityType, OwnershipType, Pharmacy } from '@/types/database';
import { isValidBangladeshCoordinate } from '@/lib/utils';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export interface BBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

/**
 * Compact city-area bounding boxes for all 8 Bangladesh divisions so Overpass
 * queries return fast, reliable real-world healthcare records without timeouts.
 */
export const DIVISION_OVERPASS_BBOX: Record<string, BBox> = {
  Dhaka: { south: 23.68, west: 90.31, north: 23.90, east: 90.51 },
  Chattogram: { south: 22.26, west: 91.74, north: 22.45, east: 91.90 },
  Rajshahi: { south: 24.33, west: 88.54, north: 24.42, east: 88.66 },
  Khulna: { south: 22.77, west: 89.49, north: 22.88, east: 89.60 },
  Barishal: { south: 22.66, west: 90.31, north: 22.74, east: 90.40 },
  Sylhet: { south: 24.85, west: 91.81, north: 24.94, east: 91.92 },
  Rangpur: { south: 25.70, west: 89.20, north: 25.79, east: 89.32 },
  Mymensingh: { south: 24.71, west: 90.37, north: 24.79, east: 90.46 },
};

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export interface LiveOsmPayload {
  facilities: Facility[];
  pharmacies: Pharmacy[];
  doctors: Doctor[];
  fetchedAt: string;
  scopeLabel: string;
}

const CACHE_PREFIX = 'medifind_osm_cache_v1_';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours respectful client cache

function readCache(key: string): LiveOsmPayload | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveOsmPayload;
    if (!parsed.fetchedAt) return null;
    if (Date.now() - new Date(parsed.fetchedAt).getTime() > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key: string, payload: LiveOsmPayload) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota limits
  }
}

function buildAddress(tags: Record<string, string>, fallbackDistrict: string): string {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || fallbackDistrict,
    tags['addr:postcode'],
  ].filter(Boolean);
  return parts.join(', ') || `${fallbackDistrict}, Bangladesh`;
}

function detectOwnership(tags: Record<string, string>, name: string): OwnershipType {
  const op = (tags['operator:type'] || tags['operator'] || '').toLowerCase();
  const n = name.toLowerCase();
  if (op.includes('government') || op.includes('public') || n.includes('medical college') || n.includes('sadar hospital') || n.includes('national institute') || n.includes('general hospital')) {
    return 'Government';
  }
  if (op.includes('ngo') || op.includes('charity') || n.includes('icddr') || n.includes('red crescent') || n.includes('brac') || n.includes('ad-din')) {
    return 'NGO';
  }
  return 'Private';
}

function detectFacilityType(tags: Record<string, string>, name: string): FacilityType {
  const amenity = tags.amenity || '';
  const healthcare = tags.healthcare || '';
  const n = name.toLowerCase();

  if (amenity === 'pharmacy' || healthcare === 'pharmacy') return 'pharmacy';
  if (healthcare === 'laboratory' || n.includes('diagnostic') || n.includes('pathology') || n.includes('imaging')) {
    return 'diagnostic_centre';
  }
  if (n.includes('medical college')) return 'medical_college';
  if (n.includes('community clinic')) return 'community_clinic';
  if (amenity === 'clinic' || healthcare === 'clinic' || n.includes('clinic')) return 'clinic';
  if (n.includes('national institute') || n.includes('specialized') || n.includes('specialised')) {
    return 'specialized';
  }
  if (amenity === 'hospital' || healthcare === 'hospital') {
    return detectOwnership(tags, name) === 'Government' ? 'government_hospital' : 'private_hospital';
  }
  return 'other';
}

function mapOverpassElements(
  elements: OverpassElement[],
  defaultDivision: string,
  scopeLabel: string
): LiveOsmPayload {
  const fetchedAt = new Date().toISOString();
  const dateOnly = fetchedAt.split('T')[0];

  const facilities: Facility[] = [];
  const pharmacies: Pharmacy[] = [];
  const doctors: Doctor[] = [];

  for (const el of elements) {
    const tags = el.tags;
    if (!tags) continue;

    const nameEn = (tags['name:en'] || tags.name || '').trim();
    const nameBn = (tags['name:bn'] || '').trim() || null;
    if (!nameEn) continue;

    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined || !isValidBangladeshCoordinate(lat, lon)) continue;

    const phone = (tags.phone || tags['contact:phone'] || '').trim() || null;
    const email = (tags.email || tags['contact:email'] || '').trim() || null;
    const website = (tags.website || tags['contact:website'] || '').trim() || null;
    const district = tags['addr:district'] || tags['addr:city'] || defaultDivision;
    const upazila = tags['addr:suburb'] || tags['addr:neighbourhood'] || '';
    const address = buildAddress(tags, district);
    const osmUrl = `https://www.openstreetmap.org/${el.type}/${el.id}`;
    const idBase = `osm-${el.type[0]}-${el.id}`;

    if (tags.amenity === 'pharmacy' || tags.healthcare === 'pharmacy') {
      pharmacies.push({
        id: `phm-${idBase}`,
        name: nameEn,
        address,
        division: defaultDivision,
        district,
        upazila,
        phone,
        latitude: lat,
        longitude: lon,
        source_name: 'OpenStreetMap (Live Overpass API)',
        source_url: osmUrl,
        verification_status: 'community_submitted',
        last_verified_at: dateOnly,
      });
      continue;
    }

    if (tags.amenity === 'doctors' || tags.healthcare === 'doctor') {
      doctors.push({
        id: `doc-${idBase}`,
        name: nameEn,
        specialty: tags['healthcare:speciality'] || 'General Practice',
        qualifications: null,
        facility_id: null,
        affiliated_facility_name: tags['addr:street'] || district,
        division: defaultDivision,
        district,
        chamber_address: address,
        phone,
        source_name: 'OpenStreetMap (Live Overpass API)',
        source_url: osmUrl,
        verification_status: 'community_submitted',
        last_verified_at: dateOnly,
      });
      continue;
    }

    facilities.push({
      id: `fac-${idBase}`,
      name_en: nameEn,
      name_bn: nameBn,
      facility_type: detectFacilityType(tags, nameEn),
      ownership: detectOwnership(tags, nameEn),
      division: defaultDivision,
      district,
      upazila,
      address,
      latitude: lat,
      longitude: lon,
      phone,
      email,
      website,
      source_name: 'OpenStreetMap (Live Overpass API)',
      source_url: osmUrl,
      verification_status: 'community_submitted',
      last_verified_at: dateOnly,
      is_active: true,
      created_at: fetchedAt,
      updated_at: fetchedAt,
    });
  }

  return { facilities, pharmacies, doctors, fetchedAt, scopeLabel };
}

async function queryOverpass(ql: string): Promise<OverpassElement[]> {
  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 18000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(ql)}`,
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);
      if (!res.ok) {
        throw new Error(`Overpass API returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as { elements?: OverpassElement[] };
      return Array.isArray(data.elements) ? data.elements : [];
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Failed to fetch OpenStreetMap data');
    }
  }
  throw lastError ?? new Error('All OpenStreetMap Overpass mirrors are currently unavailable.');
}

/**
 * Fetches real hospitals, clinics, diagnostic laboratories, pharmacies, and doctors
 * from the free public OpenStreetMap Overpass API inside a division bounding box.
 */
export async function fetchDivisionHealthDataFromOsm(
  division: string,
  forceRefresh = false
): Promise<LiveOsmPayload> {
  const bbox = DIVISION_OVERPASS_BBOX[division];
  if (!bbox) {
    throw new Error(`Unknown division: ${division}`);
  }
  const cacheKey = `div_${division.toLowerCase()}`;
  if (!forceRefresh) {
    const cached = readCache(cacheKey);
    if (cached) return cached;
  }

  const box = `${bbox.south},${bbox.west},${bbox.north},${bbox.east}`;
  const ql = `
[out:json][timeout:18];
(
  nwr["amenity"="hospital"](${box});
  nwr["amenity"="clinic"](${box});
  nwr["amenity"="pharmacy"](${box});
  nwr["amenity"="doctors"](${box});
  nwr["healthcare"="laboratory"](${box});
  nwr["healthcare"="diagnostic"](${box});
);
out center 180;
`;

  const elements = await queryOverpass(ql);
  const payload = mapOverpassElements(elements, division, `${division} Division`);
  writeCache(cacheKey, payload);
  return payload;
}

/**
 * Fetches real nearby healthcare facilities around the user's GPS coordinates
 * using a respectful 5 km radius via the free OpenStreetMap Overpass API.
 */
export async function fetchNearbyHealthDataFromOsm(
  lat: number,
  lon: number,
  radiusMeters = 5000
): Promise<LiveOsmPayload> {
  const ql = `
[out:json][timeout:18];
(
  nwr["amenity"="hospital"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="clinic"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="pharmacy"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="doctors"](around:${radiusMeters},${lat},${lon});
  nwr["healthcare"="laboratory"](around:${radiusMeters},${lat},${lon});
);
out center 120;
`;
  const elements = await queryOverpass(ql);
  return mapOverpassElements(elements, 'Dhaka', `Within ${Math.round(radiusMeters / 1000)} km`);
}
