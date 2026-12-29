import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Validates that a dynamic URL uses a safe http/https/tel/mailto scheme.
 */
export function safeUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed, 'https://medifind.local');
    if (['http:', 'https:', 'tel:', 'mailto:'].includes(parsed.protocol)) {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Calculates straight-line Haversine distance in kilometers between two coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(km: number | null | undefined, lang: 'en' | 'bn'): string {
  if (km === null || km === undefined || Number.isNaN(km)) return '';
  if (km < 1) {
    const m = Math.round(km * 1000);
    return lang === 'bn' ? `${toBanglaDigits(m)} মিটার (সরলরৈখিক)` : `${m} m (straight-line)`;
  }
  const rounded = km.toFixed(1);
  return lang === 'bn'
    ? `${toBanglaDigits(rounded)} কিমি (সরলরৈখিক)`
    : `${rounded} km (straight-line)`;
}

export function toBanglaDigits(input: string | number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function formatDateBD(dateIso: string | null | undefined, lang: 'en' | 'bn'): string {
  if (!dateIso) return lang === 'bn' ? 'তারিখ নেই' : 'Not recorded';
  try {
    const d = new Date(dateIso);
    if (Number.isNaN(d.getTime())) return dateIso;
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Dhaka',
    }).format(d);
  } catch {
    return dateIso;
  }
}

export function formatBDT(amount: number, lang: 'en' | 'bn'): string {
  const formatted = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-BD', {
    maximumFractionDigits: 0,
  }).format(amount);
  return lang === 'bn' ? `৳${formatted}` : `BDT ${formatted}`;
}

export function buildDirectionsUrl(lat: number, lon: number): string {
  return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(`${lat},${lon}`)}`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lon}`)}`;
}

export function isValidBangladeshCoordinate(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= 20.5 &&
    lat <= 26.7 &&
    lon >= 88.0 &&
    lon <= 92.8
  );
}

export function normalizeText(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
