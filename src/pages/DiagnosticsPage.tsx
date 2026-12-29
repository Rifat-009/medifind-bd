import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CorrectionModal } from '@/components/CorrectionModal';
import { LocationControl } from '@/components/LocationControl';
import { OsmSyncBar } from '@/components/OsmSyncBar';
import { BANGLADESH_DIVISIONS, COPY, getDivisionLabel, VERIFICATION_LABELS } from '@/i18n/translations';
import { buildDirectionsUrl, formatBDT, formatDateBD, formatDistance, haversineDistanceKm } from '@/lib/utils';
import type { Facility } from '@/types/database';

export default function DiagnosticsPage() {
  const { language, facilities, services, userLocation } = useApp();
  const t = COPY[language];

  const [query, setQuery] = useState('');
  const [division, setDivision] = useState('');
  const [reportTarget, setReportTarget] = useState<Facility | null>(null);

  const centres = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = facilities
      .filter((f) => f.is_active && f.facility_type === 'diagnostic_centre')
      .filter((f) => {
        if (division && f.division !== division) return false;
        if (!q) return true;
        return (
          f.name_en.toLowerCase().includes(q) ||
          (f.name_bn?.toLowerCase().includes(q) ?? false) ||
          f.district.toLowerCase().includes(q)
        );
      })
      .map((f) => ({
        centre: f,
        distanceKm:
          userLocation && f.latitude !== null && f.longitude !== null
            ? haversineDistanceKm(userLocation.lat, userLocation.lon, f.latitude, f.longitude)
            : null,
      }));
    if (userLocation) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return list;
  }, [facilities, query, division, userLocation]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900">
          {language === 'bn' ? 'ডায়াগনস্টিক সেন্টার ডিরেক্টরি' : 'Diagnostic Centre Directory'}
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          {language === 'bn'
            ? 'প্যাথলজি ও ইমেজিং কেন্দ্র খুঁজুন। কেবল প্রতিষ্ঠান কর্তৃক নিশ্চিত করা পরীক্ষার মূল্যই (BDT) হালনাগাদ তারিখসহ দেখানো হয়।'
            : 'Find pathology and imaging centres. Test prices in BDT are displayed only after confirmation by the provider along with the last updated date.'}
        </p>
      </div>

      <div className="mt-5">
        <LocationControl compact />
      </div>

      <div className="mt-4">
        <OsmSyncBar defaultDivision={division || 'Dhaka'} />
      </div>

      <div className="mt-4 bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === 'bn' ? 'নাম বা জেলা লিখুন...' : 'Search diagnostic centre or district...'}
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

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        {centres.length === 0 ? (
          <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            {language === 'bn'
              ? 'এই ফিল্টারে কোনো ডায়াগনস্টিক সেন্টার পাওয়া যায়নি।'
              : 'No diagnostic centres match your current filter.'}
          </div>
        ) : (
          centres.map(({ centre, distanceKm }) => {
            const centreServices = services.filter((s) => s.facility_id === centre.id);
            return (
              <article
                key={centre.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <p
                    className={`text-xs font-medium mb-1.5 ${
                      centre.verification_status === 'verified'
                        ? 'text-[#0F9D75]'
                        : 'text-[#0B63CE]'
                    }`}
                  >
                    {VERIFICATION_LABELS[centre.verification_status][language]}
                  </p>
                  <Link
                    to={`/facilities/${centre.id}`}
                    className="text-lg font-semibold text-slate-900 hover:text-[#0B63CE]"
                  >
                    {language === 'bn' && centre.name_bn ? centre.name_bn : centre.name_en}
                  </Link>
                  <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      {centre.address} ({centre.district}, {getDivisionLabel(centre.division, language)})
                      {distanceKm !== null && (
                        <span className="font-mono tabular-nums text-slate-700">
                          {' '}· {formatDistance(distanceKm, language)}
                        </span>
                      )}
                    </span>
                  </p>

                  {centreServices.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        {language === 'bn' ? 'সেবার ধরন:' : 'Recorded service categories:'}
                      </p>
                      {centreServices.map((srv) => (
                        <div key={srv.id} className="flex items-center justify-between text-xs">
                          <span className="text-slate-700">{srv.service_name}</span>
                          <span className="font-mono text-slate-500">
                            {srv.confirmed_price_bdt !== null
                              ? `${formatBDT(srv.confirmed_price_bdt, language)} (${formatDateBD(srv.last_verified_at, language)})`
                              : language === 'bn'
                              ? 'মূল্য নিশ্চিত নয়'
                              : 'Price not confirmed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs">
                    <Link
                      to={`/facilities/${centre.id}`}
                      className="font-semibold text-[#0B63CE] hover:underline"
                    >
                      {t.actions.details}
                    </Link>
                    {centre.latitude !== null && centre.longitude !== null && (
                      <a
                        href={buildDirectionsUrl(centre.latitude, centre.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0B63CE]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>OSM</span>
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportTarget(centre)}
                    className="text-xs font-medium text-slate-600 hover:text-[#0B63CE]"
                  >
                    {t.actions.report}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      <CorrectionModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="diagnostic"
        targetId={reportTarget?.id ?? null}
        targetName={reportTarget?.name_en ?? ''}
      />
    </div>
  );
}
