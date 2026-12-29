import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Facility, FacilityType, Language } from '@/types/database';
import { FACILITY_TYPE_LABELS } from '@/i18n/translations';
import { buildDirectionsUrl, formatDistance, haversineDistanceKm } from '@/lib/utils';

interface LeafletMapProps {
  facilities: Facility[];
  userLocation?: {
    lat: number;
    lon: number;
    accuracy?: number;
    source?: 'gps' | 'manual';
    label?: string;
  } | null;
  selectedFacilityId?: string | null;
  onSelectFacility?: (facility: Facility) => void;
  language: Language;
  heightClass?: string;
  zoom?: number;
  center?: [number, number];
}

const MARKER_COLORS: Record<FacilityType, string> = {
  medical_college: '#0B63CE',
  government_hospital: '#0B63CE',
  specialized: '#1E3A8A',
  private_hospital: '#0284C7',
  clinic: '#0F9D75',
  community_clinic: '#059669',
  diagnostic_centre: '#475569',
  pharmacy: '#0D9488',
  other: '#64748B',
};

function createPinIcon(color: string, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 26;
  return L.divIcon({
    className: 'medifind-custom-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 2C9.925 2 5 6.925 5 13C5 21 16 30 16 30C16 30 27 21 27 13C27 6.925 22.075 2 16 2Z" fill="${color}" stroke="#FFFFFF" stroke-width="${isSelected ? 2.5 : 2}"/>
      <circle cx="16" cy="13" r="4.5" fill="#FFFFFF"/>
    </svg>`,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function LeafletMap({
  facilities,
  userLocation,
  selectedFacilityId,
  onSelectFacility,
  language,
  heightClass = 'h-[520px]',
  zoom = 7,
  center = [23.8103, 90.4125],
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validFacilities = facilities.filter(
      (f) => f.latitude !== null && f.longitude !== null
    );

    validFacilities.forEach((f) => {
      const lat = f.latitude as number;
      const lon = f.longitude as number;
      const isSelected = f.id === selectedFacilityId;
      const color = MARKER_COLORS[f.facility_type] ?? '#0B63CE';
      const marker = L.marker([lat, lon], {
        icon: createPinIcon(color, isSelected),
        title: f.name_en,
      });

      const title = escapeHtml(
        language === 'bn' && f.name_bn ? f.name_bn : f.name_en
      );
      const typeLabel = escapeHtml(FACILITY_TYPE_LABELS[f.facility_type][language]);
      const locText = escapeHtml(`${f.district}, ${f.division}`);
      const distText =
        userLocation
          ? `<div style="font-size:11px;color:#334155;margin-top:4px;font-family:monospace;">${escapeHtml(
              formatDistance(
                haversineDistanceKm(userLocation.lat, userLocation.lon, lat, lon),
                language
              )
            )}</div>`
          : '';
      const dirUrl = escapeHtml(buildDirectionsUrl(lat, lon));
      const detailHash = `#/facilities/${encodeURIComponent(f.id)}`;

      marker.bindPopup(
        `<div style="min-width:210px;max-width:260px;">
          <div style="font-size:11px;font-weight:600;color:#0B63CE;margin-bottom:2px;">${typeLabel}</div>
          <div style="font-size:13px;font-weight:600;color:#0F172A;line-height:1.35;">${title}</div>
          <div style="font-size:12px;color:#475569;margin-top:3px;">${locText}</div>
          ${distText}
          <div style="display:flex;gap:12px;margin-top:10px;padding-top:8px;border-top:1px solid #E2E8F0;font-size:12px;">
            <a href="${detailHash}" style="color:#0B63CE;font-weight:600;text-decoration:none;">${
              language === 'bn' ? 'বিস্তারিত' : 'View details'
            }</a>
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" style="color:#475569;text-decoration:none;">${
              language === 'bn' ? 'দিকনির্দেশনা' : 'Directions'
            }</a>
          </div>
        </div>`
      );

      marker.on('click', () => {
        onSelectFacility?.(f);
      });

      marker.addTo(layer);

      if (isSelected) {
        map.setView([lat, lon], Math.max(map.getZoom(), 13), { animate: true });
        marker.openPopup();
      }
    });

    if (userLocation) {
      if (userLocation.source === 'gps' && userLocation.accuracy && userLocation.accuracy < 50000) {
        L.circle([userLocation.lat, userLocation.lon], {
          radius: userLocation.accuracy,
          color: '#0F9D75',
          weight: 1,
          fillColor: '#0F9D75',
          fillOpacity: 0.12,
        }).addTo(layer);
      }
      const userMarker = L.circleMarker([userLocation.lat, userLocation.lon], {
        radius: 8,
        fillColor: '#0F9D75',
        fillOpacity: 1,
        color: '#FFFFFF',
        weight: 3,
      });
      const locTitle =
        userLocation.source === 'manual' && userLocation.label
          ? language === 'bn'
            ? `নির্বাচিত শহর: ${escapeHtml(userLocation.label)}`
            : `Selected area: ${escapeHtml(userLocation.label)}`
          : language === 'bn'
          ? 'আপনার বর্তমান অবস্থান'
          : 'Your GPS location';
      const accLine =
        userLocation.source === 'gps' && userLocation.accuracy
          ? `<div style="font-size:11px;color:#475569;margin-top:2px;font-family:monospace;">±${Math.round(
              userLocation.accuracy
            )}m accuracy</div>`
          : '';
      userMarker.bindPopup(
        `<div style="font-size:12px;font-weight:600;color:#0F172A;">${locTitle}${accLine}</div>`
      );
      userMarker.addTo(layer);
    }

    if (!selectedFacilityId) {
      if (userLocation && validFacilities.length === 0) {
        map.setView([userLocation.lat, userLocation.lon], userLocation.source === 'gps' ? 13 : 11);
      } else if (validFacilities.length === 1) {
        const only = validFacilities[0];
        const bounds = L.latLngBounds([[only.latitude as number, only.longitude as number]]);
        if (userLocation) {
          bounds.extend([userLocation.lat, userLocation.lon]);
          map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
        } else {
          map.setView([only.latitude as number, only.longitude as number], 14);
        }
      } else if (validFacilities.length > 1) {
        const bounds = L.latLngBounds(
          validFacilities.map((f) => [f.latitude as number, f.longitude as number])
        );
        if (userLocation) bounds.extend([userLocation.lat, userLocation.lon]);
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
      }
    }
  }, [facilities, userLocation, selectedFacilityId, language]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-slate-200 bg-slate-100 overflow-hidden`}
      aria-label="Interactive OpenStreetMap healthcare facility map"
    />
  );
}
