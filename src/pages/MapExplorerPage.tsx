import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { BANGLADESH_DIVISIONS, COPY, FACILITY_TYPE_LABELS } from '@/i18n/translations';
import { buildDirectionsUrl, formatDistance, haversineDistanceKm } from '@/lib/utils';
import { LocationControl } from '@/components/LocationControl';
import { OsmSyncBar } from '@/components/OsmSyncBar';
import type { Facility, FacilityType } from '@/types/database';

const LeafletMap = lazy(() => import('@/components/LeafletMap'));

export default function MapExplorerPage() {
  const {
    language,
    facilities,
    userLocation,
  } = useApp();
  const t = COPY[language];

  const [query, setQuery] = useState('');
  const [division, setDivision] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selected, setSelected] = useState<Facility | null>(null);

  const mappedFacilities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = facilities.filter(
      (f) => f.is_active && f.latitude !== null && f.longitude !== null
    );
    return list
      .filter((f) => {
        if (division && f.division !== division) return false;
        if (typeFilter && f.facility_type !== typeFilter) return false;
        if (!q) return true;
        return (
          f.name_en.toLowerCase().includes(q) ||
          (f.name_bn?.toLowerCase().includes(q) ?? false) ||
          f.district.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (!userLocation) return a.name_en.localeCompare(b.name_en);
        const da = haversineDistanceKm(userLocation.lat, userLocation.lon, a.latitude!, a.longitude!);
        const db = haversineDistanceKm(userLocation.lat, userLocation.lon, b.latitude!, b.longitude!);
        return da - db;
      });
  }, [facilities, query, division, typeFilter, userLocation]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {language === 'bn' ? 'ইন্টারেক্টিভ হেলথকেয়ার ম্যাপ' : 'Interactive Map Explorer'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {language === 'bn'
              ? 'OpenStreetMap ও Leaflet ব্যবহার করে স্বাস্থ্যসেবা কেন্দ্রের অবস্থান খুঁজুন।'
              : 'Explore mapped hospitals, clinics, diagnostic centres, and pharmacies using OpenStreetMap.'}
          </p>
        </div>

        <div className="self-start sm:self-auto">
          <LocationControl compact onLocationChange={() => setSelected(null)} />
        </div>
      </div>

      <div className="mt-4">
        <OsmSyncBar defaultDivision={division || 'Dhaka'} />
      </div>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar List */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col max-h-[600px]">
          <div className="p-4 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={language === 'bn' ? 'ম্যাপে খুঁজুন...' : 'Search within map...'}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="h-9 px-2 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="">{t.hero.allDivisions}</option>
                {BANGLADESH_DIVISIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d[language]}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 px-2 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="">{language === 'bn' ? 'সকল ধরন' : 'All types'}</option>
                {(Object.keys(FACILITY_TYPE_LABELS) as FacilityType[]).map((type) => (
                  <option key={type} value={type}>
                    {FACILITY_TYPE_LABELS[type][language]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {mappedFacilities.length}{' '}
              {language === 'bn' ? 'টি ম্যাপ করা কেন্দ্র' : 'mapped facilities'}
            </p>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {mappedFacilities.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                {language === 'bn' ? 'কোনো ম্যাপ করা কেন্দ্র পাওয়া যায়নি।' : 'No matching mapped facilities.'}
              </div>
            ) : (
              mappedFacilities.map((f) => {
                const dist = userLocation
                  ? haversineDistanceKm(userLocation.lat, userLocation.lon, f.latitude!, f.longitude!)
                  : null;
                const active = selected?.id === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelected(f)}
                    className={`w-full text-left p-4 transition-colors ${
                      active ? 'bg-[#EEF5FC]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-medium text-[#0B63CE]">
                      {FACILITY_TYPE_LABELS[f.facility_type][language]}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                      {language === 'bn' && f.name_bn ? f.name_bn : f.name_en}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {f.district}, {f.division}
                      {dist !== null && (
                        <span className="font-mono tabular-nums text-slate-700">
                          {' '}· {formatDistance(dist, language)}
                        </span>
                      )}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Map Canvas */}
        <div className="lg:col-span-8 space-y-4">
          <Suspense
            fallback={
              <div className="h-[540px] rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-sm text-slate-500">
                Loading interactive OpenStreetMap...
              </div>
            }
          >
            <LeafletMap
              facilities={mappedFacilities}
              userLocation={userLocation}
              selectedFacilityId={selected?.id ?? null}
              onSelectFacility={setSelected}
              language={language}
              heightClass="h-[540px]"
            />
          </Suspense>

          {/* Legend & Honesty note */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0B63CE] mr-1.5" />
                {language === 'bn' ? 'সরকারি / মেডিকেল কলেজ' : 'Government / Medical College'}
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0F9D75] mr-1.5" />
                {language === 'bn' ? 'ক্লিনিক' : 'Clinic'}
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#475569] mr-1.5" />
                {language === 'bn' ? 'ডায়াগনস্টিক' : 'Diagnostic'}
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0D9488] mr-1.5" />
                {language === 'bn' ? 'ফার্মেসি' : 'Pharmacy'}
              </span>
            </div>
            <p className="text-slate-500">
              {language === 'bn'
                ? 'দূরত্ব সরলরৈখিক; রাস্তার দূরত্বের জন্য OSM দিকনির্দেশনা ব্যবহার করুন।'
                : 'Straight-line distance only. No Nominatim autocomplete is queried.'}
            </p>
          </div>

          {/* Selected Facility Quick Panel */}
          {selected && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#0B63CE]">
                  {FACILITY_TYPE_LABELS[selected.facility_type][language]} · {selected.district}
                </p>
                <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {language === 'bn' && selected.name_bn ? selected.name_bn : selected.name_en}
                </h2>
                <p className="text-xs text-slate-500 mt-1">{selected.address}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/facilities/${selected.id}`}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B63CE] text-white hover:bg-[#094FA6] whitespace-nowrap"
                >
                  {t.actions.details}
                </Link>
                <a
                  href={buildDirectionsUrl(selected.latitude!, selected.longitude!)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>OSM</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
