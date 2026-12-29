import { z } from 'zod';
import type { Facility, FacilityType, ImportReport, OwnershipType } from '@/types/database';
import { isValidBangladeshCoordinate, normalizeText } from '@/lib/utils';

const validFacilityTypes = new Set<FacilityType>([
  'government_hospital',
  'private_hospital',
  'medical_college',
  'clinic',
  'community_clinic',
  'diagnostic_centre',
  'specialized',
  'pharmacy',
  'other',
]);

const validOwnership = new Set<OwnershipType>([
  'Government',
  'Private',
  'NGO',
  'Autonomous',
]);

export const rawFacilityRowSchema = z.object({
  name_en: z.string().min(2),
  name_bn: z.string().optional().nullable(),
  facility_type: z.string().optional(),
  ownership: z.string().optional(),
  division: z.string().min(2),
  district: z.string().min(2),
  upazila: z.string().optional().default(''),
  address: z.string().optional().default(''),
  latitude: z.union([z.number(), z.string()]).optional().nullable(),
  longitude: z.union([z.number(), z.string()]).optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  source_name: z.string().optional(),
  source_url: z.string().optional(),
});

/**
 * Parses CSV lines respecting quoted fields and commas inside quotes.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const splitRow = (row: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        if (inQuotes && row[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase().trim());
  return lines.slice(1).map((line) => {
    const cols = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
}

export function validateFacilityImport(
  rawRows: Record<string, unknown>[],
  existingFacilities: Facility[],
  defaultSourceName = 'Admin CSV/JSON Import',
  defaultSourceUrl = 'https://hris.mohfw.gov.bd/public/facility-registry/'
): ImportReport {
  const seenKeys = new Map<string, string>();
  existingFacilities.forEach((f) => {
    seenKeys.set(`${normalizeText(f.name_en)}|${normalizeText(f.district)}`, f.name_en);
  });

  const validRows: Facility[] = [];
  const duplicates: ImportReport['duplicates'] = [];
  const invalidCoordinates: ImportReport['invalidCoordinates'] = [];
  const missingFields: ImportReport['missingFields'] = [];

  rawRows.forEach((raw, idx) => {
    const rowNum = idx + 1;
    const nameRaw = String(raw.name_en ?? '').trim();
    const districtRaw = String(raw.district ?? '').trim();
    const divisionRaw = String(raw.division ?? '').trim();

    const missing: string[] = [];
    if (!nameRaw) missing.push('name_en');
    if (!divisionRaw) missing.push('division');
    if (!districtRaw) missing.push('district');
    if (missing.length > 0) {
      missingFields.push({ row: rowNum, name: nameRaw || '(unnamed row)', fields: missing });
      return;
    }

    const parsed = rawFacilityRowSchema.safeParse(raw);
    if (!parsed.success) {
      missingFields.push({
        row: rowNum,
        name: nameRaw,
        fields: parsed.error.issues.map((i) => i.path.join('.')),
      });
      return;
    }

    const data = parsed.data;
    const key = `${normalizeText(data.name_en)}|${normalizeText(data.district)}`;
    if (seenKeys.has(key)) {
      duplicates.push({
        row: rowNum,
        name: data.name_en,
        matchedWith: seenKeys.get(key) ?? data.name_en,
      });
      return;
    }

    let lat: number | null = null;
    let lon: number | null = null;
    if (data.latitude !== undefined && data.latitude !== null && String(data.latitude).trim() !== '') {
      const parsedLat = Number(data.latitude);
      const parsedLon = Number(data.longitude);
      if (!isValidBangladeshCoordinate(parsedLat, parsedLon)) {
        invalidCoordinates.push({
          row: rowNum,
          name: data.name_en,
          lat: data.latitude,
          lon: data.longitude,
        });
      } else {
        lat = parsedLat;
        lon = parsedLon;
      }
    }

    const normalizedType = String(data.facility_type ?? 'other').trim().toLowerCase() as FacilityType;
    const facilityType: FacilityType = validFacilityTypes.has(normalizedType)
      ? normalizedType
      : 'other';

    const rawOwn = String(data.ownership ?? 'Private').trim();
    const matchedOwn = (['Government', 'Private', 'NGO', 'Autonomous'] as OwnershipType[]).find(
      (o) => o.toLowerCase() === rawOwn.toLowerCase()
    );
    const ownership: OwnershipType = matchedOwn && validOwnership.has(matchedOwn)
      ? matchedOwn
      : 'Private';

    const now = new Date().toISOString();
    const record: Facility = {
      id: `imp-${Date.now()}-${rowNum}`,
      name_en: data.name_en.trim(),
      name_bn: data.name_bn ? String(data.name_bn).trim() : null,
      facility_type: facilityType,
      ownership,
      division: data.division.trim(),
      district: data.district.trim(),
      upazila: data.upazila?.trim() || '',
      address: data.address?.trim() || '',
      latitude: lat,
      longitude: lon,
      phone: data.phone ? String(data.phone).trim() : null,
      email: data.email ? String(data.email).trim() : null,
      website: data.website ? String(data.website).trim() : null,
      source_name: data.source_name?.trim() || defaultSourceName,
      source_url: data.source_url?.trim() || defaultSourceUrl,
      verification_status: 'unverified',
      last_verified_at: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    };

    seenKeys.set(key, record.name_en);
    validRows.push(record);
  });

  return {
    totalRows: rawRows.length,
    validRows,
    duplicates,
    invalidCoordinates,
    missingFields,
  };
}

export function findPotentialDuplicates(facilities: Facility[]): [Facility, Facility, string][] {
  const matches: [Facility, Facility, string][] = [];
  for (let i = 0; i < facilities.length; i++) {
    for (let j = i + 1; j < facilities.length; j++) {
      const a = facilities[i];
      const b = facilities[j];
      const sameNameDistrict =
        normalizeText(a.name_en) === normalizeText(b.name_en) &&
        normalizeText(a.district) === normalizeText(b.district);
      if (sameNameDistrict) {
        matches.push([a, b, 'Matching English name and district']);
        continue;
      }
      if (
        a.latitude !== null &&
        a.longitude !== null &&
        b.latitude !== null &&
        b.longitude !== null &&
        Math.abs(a.latitude - b.latitude) < 0.0005 &&
        Math.abs(a.longitude - b.longitude) < 0.0005
      ) {
        matches.push([a, b, 'Coordinates within ~55 metres']);
      }
    }
  }
  return matches;
}
