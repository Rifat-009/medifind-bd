import { Link } from 'react-router-dom';
import { Bookmark, ExternalLink, MapPin, Phone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  COPY,
  FACILITY_TYPE_LABELS,
  getDivisionLabel,
  OWNERSHIP_LABELS,
  VERIFICATION_LABELS,
} from '@/i18n/translations';
import { buildDirectionsUrl, cn, formatDateBD, formatDistance, safeUrl } from '@/lib/utils';
import type { Facility } from '@/types/database';

interface FacilityCardProps {
  facility: Facility;
  distanceKm?: number | null;
  onReport?: (facility: Facility) => void;
}

export function FacilityCard({ facility, distanceKm, onReport }: FacilityCardProps) {
  const { language, isItemSaved, toggleSavedItem } = useApp();
  const t = COPY[language];
  const saved = isItemSaved('facility', facility.id);

  const primaryName =
    language === 'bn' && facility.name_bn ? facility.name_bn : facility.name_en;
  const secondaryName =
    language === 'bn' ? (facility.name_bn ? facility.name_en : null) : facility.name_bn;

  const telHref = facility.phone ? safeUrl(`tel:${facility.phone.replace(/\s+/g, '')}`) : null;

  return (
    <article className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300">
      <div>
        {/* Unboxed quiet metadata row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
          <span className="font-medium text-[#0B63CE]">
            {FACILITY_TYPE_LABELS[facility.facility_type][language]}
          </span>
          <span aria-hidden="true">·</span>
          <span>{OWNERSHIP_LABELS[facility.ownership]?.[language] ?? facility.ownership}</span>
          <span aria-hidden="true">·</span>
          <span
            className={cn(
              facility.verification_status === 'verified'
                ? 'text-[#0F9D75] font-medium'
                : facility.verification_status === 'demo_sample'
                ? 'text-[#B45309] font-medium'
                : 'text-slate-500'
            )}
          >
            {VERIFICATION_LABELS[facility.verification_status][language]}
          </span>
        </div>

        <Link
          to={`/facilities/${facility.id}`}
          className="block group focus-visible:rounded"
        >
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-[#0B63CE] transition-colors leading-snug">
            {primaryName}
          </h3>
          {secondaryName && (
            <p className="text-sm text-slate-500 mt-0.5 leading-snug">{secondaryName}</p>
          )}
        </Link>

        <div className="mt-3 flex items-start gap-2 text-sm text-slate-600">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            {facility.address || `${facility.upazila}, ${facility.district}`}
            <span className="block text-xs text-slate-500 mt-0.5">
              {facility.upazila ? `${facility.upazila}, ` : ''}
              {facility.district}, {getDivisionLabel(facility.division, language)}
              {distanceKm !== null && distanceKm !== undefined && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono text-xs tabular-nums text-slate-700">
                    {formatDistance(distanceKm, language)}
                  </span>
                </>
              )}
            </span>
          </span>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {language === 'bn' ? 'উৎস: ' : 'Source: '}
          {facility.source_name}
          <span aria-hidden="true"> · </span>
          {language === 'bn' ? 'সর্বশেষ যাচাই: ' : 'Verified: '}
          <span className="tabular-nums">
            {formatDateBD(facility.last_verified_at, language)}
          </span>
        </p>
      </div>

      {/* Action footer */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Link
            to={`/facilities/${facility.id}`}
            className="text-sm font-semibold text-[#0B63CE] hover:underline whitespace-nowrap shrink-0"
          >
            {t.actions.details}
          </Link>
          {telHref && (
            <a
              href={telHref}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-[#0B63CE] whitespace-nowrap shrink-0"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="tabular-nums">{t.actions.call}</span>
            </a>
          )}
          {facility.latitude !== null && facility.longitude !== null && (
            <a
              href={buildDirectionsUrl(facility.latitude, facility.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0B63CE] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>OSM</span>
            </a>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onReport && (
            <button
              type="button"
              onClick={() => onReport(facility)}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {t.actions.report}
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleSavedItem('facility', facility.id)}
            aria-label={saved ? 'Remove from saved facilities' : 'Save facility'}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0',
              saved
                ? 'bg-[#EEF5FC] text-[#0B63CE]'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            <Bookmark className={cn('w-3.5 h-3.5', saved && 'fill-current')} />
            <span>{saved ? t.actions.saved : t.actions.save}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
