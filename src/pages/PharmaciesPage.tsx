import { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, MapPin, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CorrectionModal } from '@/components/CorrectionModal';
import { LocationControl } from '@/components/LocationControl';
import { OsmSyncBar } from '@/components/OsmSyncBar';
import { BANGLADESH_DIVISIONS, COPY, getDivisionLabel, VERIFICATION_LABELS } from '@/i18n/translations';
import { buildDirectionsUrl, cn, formatDateBD, formatDistance, haversineDistanceKm, safeUrl } from '@/lib/utils';
import type { Pharmacy } from '@/types/database';

export default function PharmaciesPage() {
  const { language, pharmacies, userLocation, isItemSaved, toggleSavedItem } = useApp();
  const t = COPY[language];

  const [query, setQuery] = useState('');
  const [division, setDivision] = useState('');
  const [reportTarget, setReportTarget] = useState<Pharmacy | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = pharmacies
      .filter((p) => {
        if (division && p.division !== division) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.upazila.toLowerCase().includes(q)
        );
      })
      .map((p) => ({
        pharmacy: p,
        distanceKm:
          userLocation && p.latitude !== null && p.longitude !== null
            ? haversineDistanceKm(userLocation.lat, userLocation.lon, p.latitude, p.longitude)
            : null,
      }));
    if (userLocation) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return list;
  }, [pharmacies, query, division, userLocation]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900">
          {language === 'bn' ? 'ফার্মেসি ডিরেক্টরি' : 'Pharmacy Directory'}
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          {language === 'bn'
            ? 'এলাকা অনুযায়ী ফার্মেসি খুঁজুন। নির্ভরযোগ্য ও সাম্প্রতিক উৎস ছাড়া ওষুধের মজুত দাবি করা হয় না। প্রেসক্রিপশন ছাড়া কোনো ওষুধ গ্রহণের পরামর্শ দেওয়া হয় না।'
            : 'Locate pharmacies by division and district. MediFind BD never claims real-time medicine stock without a verified source and does not provide prescription advice.'}
        </p>
      </div>

      <div className="mt-5">
        <LocationControl compact />
      </div>

      <div className="mt-4">
        <OsmSyncBar defaultDivision={division || 'Dhaka'} />
      </div>

      {/* Filters */}
      <div className="mt-4 bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              language === 'bn' ? 'নাম, এলাকা বা জেলা লিখুন...' : 'Search pharmacy name, road, or district...'
            }
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <select
          value={division}
          onChange={(e) => setDivision(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm sm:w-52"
        >
          <option value="">{t.hero.allDivisions}</option>
          {BANGLADESH_DIVISIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d[language]}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-5 text-sm text-slate-600 tabular-nums">
        {language === 'bn'
          ? `${filtered.length}টি ফার্মেসি দেখানো হচ্ছে`
          : `Showing ${filtered.length} pharmacy record(s)`}
      </p>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(({ pharmacy: phm, distanceKm }) => {
          const saved = isItemSaved('pharmacy', phm.id);
          const telHref = phm.phone ? safeUrl(`tel:${phm.phone.replace(/\s+/g, '')}`) : null;
          return (
            <article
              key={phm.id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p
                  className={`text-xs font-medium mb-2 ${
                    phm.verification_status === 'verified'
                      ? 'text-[#0F9D75]'
                      : 'text-[#0B63CE]'
                  }`}
                >
                  {VERIFICATION_LABELS[phm.verification_status][language]}
                </p>
                <h2 className="text-base font-semibold text-slate-900 leading-snug">
                  {phm.name}
                </h2>
                <div className="mt-3 flex items-start gap-2 text-sm text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {phm.address}
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {phm.upazila}, {phm.district}, {getDivisionLabel(phm.division, language)}
                      {distanceKm !== null && (
                        <span className="font-mono tabular-nums text-slate-700">
                          {' '}· {formatDistance(distanceKm, language)}
                        </span>
                      )}
                    </span>
                  </span>
                </div>
                {telHref ? (
                  <a
                    href={telHref}
                    className="mt-2 inline-block text-xs font-medium text-[#0B63CE] hover:underline tabular-nums"
                  >
                    {phm.phone}
                  </a>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    {language === 'bn' ? 'যাচাইকৃত ফোন নম্বর নেই' : 'No verified phone number recorded'}
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-500">
                  {phm.source_name} · {formatDateBD(phm.last_verified_at, language)}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {phm.latitude !== null && phm.longitude !== null && (
                    <a
                      href={buildDirectionsUrl(phm.latitude, phm.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B63CE] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t.actions.directions}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setReportTarget(phm)}
                    className="text-xs font-medium text-slate-600 hover:text-[#0B63CE]"
                  >
                    {t.actions.report}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSavedItem('pharmacy', phm.id)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium',
                    saved ? 'bg-[#EEF5FC] text-[#0B63CE]' : 'text-slate-600 hover:bg-slate-100'
                  )}
                >
                  <Bookmark className={cn('w-3.5 h-3.5', saved && 'fill-current')} />
                  <span>{saved ? t.actions.saved : t.actions.save}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <CorrectionModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="pharmacy"
        targetId={reportTarget?.id ?? null}
        targetName={reportTarget?.name ?? ''}
      />
    </div>
  );
}
