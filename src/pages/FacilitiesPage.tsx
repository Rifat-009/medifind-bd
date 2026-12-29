import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FacilityCard } from '@/components/FacilityCard';
import { CorrectionModal } from '@/components/CorrectionModal';
import { LocationControl } from '@/components/LocationControl';
import { OsmSyncBar } from '@/components/OsmSyncBar';
import {
  BANGLADESH_DIVISIONS,
  COPY,
  FACILITY_TYPE_LABELS,
  OWNERSHIP_LABELS,
} from '@/i18n/translations';
import { haversineDistanceKm } from '@/lib/utils';
import type { Facility, FacilityType } from '@/types/database';

const PAGE_SIZE = 9;

export default function FacilitiesPage() {
  const {
    language,
    facilities,
    userLocation,
  } = useApp();
  const t = COPY[language];
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get('q') ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(queryInput);
  const [selectedDivision, setSelectedDivision] = useState(searchParams.get('division') ?? '');
  const [selectedDistrict, setSelectedDistrict] = useState(searchParams.get('district') ?? '');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') ?? '');
  const [selectedOwnership, setSelectedOwnership] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'alpha' | 'verified' | 'distance'>(
    userLocation ? 'distance' : 'alpha'
  );
  const [page, setPage] = useState(1);
  const [reportTarget, setReportTarget] = useState<Facility | null>(null);

  // Debounce local search for fast typing performance
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput.trim());
      setPage(1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  useEffect(() => {
    if (userLocation && sortBy === 'alpha') {
      setSortBy('distance');
    }
  }, [userLocation]);

  const districts = useMemo(() => {
    const set = new Set<string>();
    facilities.forEach((f) => {
      if (!selectedDivision || f.division === selectedDivision) {
        set.add(f.district);
      }
    });
    return Array.from(set).sort();
  }, [facilities, selectedDivision]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    const list = facilities
      .filter((f) => f.is_active)
      .filter((f) => {
        if (selectedDivision && f.division !== selectedDivision) return false;
        if (selectedDistrict && f.district !== selectedDistrict) return false;
        if (selectedType && f.facility_type !== selectedType) return false;
        if (selectedOwnership && f.ownership !== selectedOwnership) return false;
        if (verifiedOnly && f.verification_status !== 'verified') return false;
        if (!q) return true;
        return (
          f.name_en.toLowerCase().includes(q) ||
          (f.name_bn?.toLowerCase().includes(q) ?? false) ||
          f.district.toLowerCase().includes(q) ||
          f.division.toLowerCase().includes(q) ||
          f.upazila.toLowerCase().includes(q) ||
          f.address.toLowerCase().includes(q) ||
          FACILITY_TYPE_LABELS[f.facility_type].en.toLowerCase().includes(q)
        );
      })
      .map((f) => ({
        facility: f,
        distanceKm:
          userLocation && f.latitude !== null && f.longitude !== null
            ? haversineDistanceKm(userLocation.lat, userLocation.lon, f.latitude, f.longitude)
            : null,
      }));

    list.sort((a, b) => {
      if (sortBy === 'distance' && userLocation) {
        return (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999);
      }
      if (sortBy === 'verified') {
        const da = a.facility.last_verified_at ? new Date(a.facility.last_verified_at).getTime() : 0;
        const db = b.facility.last_verified_at ? new Date(b.facility.last_verified_at).getTime() : 0;
        return db - da;
      }
      return a.facility.name_en.localeCompare(b.facility.name_en);
    });

    return list;
  }, [
    facilities,
    debouncedQuery,
    selectedDivision,
    selectedDistrict,
    selectedType,
    selectedOwnership,
    verifiedOnly,
    sortBy,
    userLocation,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const clearAll = () => {
    setQueryInput('');
    setDebouncedQuery('');
    setSelectedDivision('');
    setSelectedDistrict('');
    setSelectedType('');
    setSelectedOwnership('');
    setVerifiedOnly(false);
    setSearchParams({});
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {language === 'bn' ? 'স্বাস্থ্যসেবা কেন্দ্র ডিরেক্টরি' : 'Healthcare Facility Directory'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {language === 'bn'
              ? 'বিভাগ, জেলা, উপজেলা, ধরন ও বাংলা/ইংরেজি নাম দিয়ে খুঁজুন।'
              : 'Search hospitals, clinics, diagnostic centres, and community clinics across Bangladesh.'}
          </p>
        </div>

        <div className="self-start md:self-auto">
          <LocationControl compact onLocationChange={() => setSortBy('distance')} />
        </div>
      </div>

      <div className="mt-6">
        <OsmSyncBar defaultDivision={selectedDivision || 'Dhaka'} />
      </div>

      {/* Filters Toolbar */}
      <div className="mt-4 bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={t.hero.searchPlaceholder}
              aria-label="Search facilities"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:border-[#0B63CE]"
            />
          </div>

          <select
            value={selectedDivision}
            onChange={(e) => {
              setSelectedDivision(e.target.value);
              setSelectedDistrict('');
              setPage(1);
            }}
            aria-label="Filter by division"
            className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="">{t.hero.allDivisions}</option>
            {BANGLADESH_DIVISIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {d[language]}
              </option>
            ))}
          </select>

          <select
            value={selectedDistrict}
            onChange={(e) => {
              setSelectedDistrict(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by district"
            className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="">{language === 'bn' ? 'সকল জেলা' : 'All Districts'}</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by facility type"
            className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="">{language === 'bn' ? 'সকল ধরন' : 'All Facility Types'}</option>
            {(Object.keys(FACILITY_TYPE_LABELS) as FacilityType[]).map((type) => (
              <option key={type} value={type}>
                {FACILITY_TYPE_LABELS[type][language]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'মালিকানা:' : 'Ownership:'}</span>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {['', 'Government', 'Private', 'NGO'].map((own) => (
                <button
                  key={own || 'all'}
                  type="button"
                  onClick={() => {
                    setSelectedOwnership(own);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedOwnership === own
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {own ? OWNERSHIP_LABELS[own][language] : language === 'bn' ? 'সকল' : 'All'}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-300 text-[#0B63CE]"
              />
              <span>{language === 'bn' ? 'শুধু যাচাইকৃত রেকর্ড' : 'Verified records only'}</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'alpha' | 'verified' | 'distance')}
              aria-label="Sort results"
              className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
            >
              <option value="alpha">{language === 'bn' ? 'নাম অনুযায়ী (A–Z)' : 'Alphabetical'}</option>
              <option value="verified">{language === 'bn' ? 'সম্প্রতি যাচাইকৃত' : 'Recently Verified'}</option>
              <option value="distance" disabled={!userLocation}>
                {language === 'bn' ? 'দূরত্ব অনুযায়ী (সরলরৈখিক)' : 'Distance (straight-line)'}
              </option>
            </select>

            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-medium text-[#0B63CE] hover:underline whitespace-nowrap"
            >
              {t.actions.clearFilters}
            </button>
          </div>
        </div>
      </div>

      {/* Results count */}
      <p className="mt-5 text-sm text-slate-600 tabular-nums">
        {language === 'bn'
          ? `মোট ${filtered.length}টি ফলাফল পাওয়া গেছে`
          : `Showing ${paginated.length} of ${filtered.length} facilities`}
      </p>

      {/* Grid or Empty state */}
      {paginated.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            {language === 'bn' ? 'কোনো কেন্দ্র পাওয়া যায়নি' : 'No facilities match your filters'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {language === 'bn'
              ? 'অনুগ্রহ করে অনুসন্ধান শব্দ বা ফিল্টার পরিবর্তন করুন।'
              : 'Try broadening your search query or clearing active filters.'}
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-4 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6]"
          >
            {t.actions.clearFilters}
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginated.map(({ facility, distanceKm }) => (
            <FacilityCard
              key={facility.id}
              facility={facility}
              distanceKm={distanceKm}
              onReport={setReportTarget}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            {t.actions.previous}
          </button>
          <span className="text-sm text-slate-600 tabular-nums">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            {t.actions.next}
          </button>
        </div>
      )}

      <CorrectionModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="facility"
        targetId={reportTarget?.id ?? null}
        targetName={reportTarget?.name_en ?? ''}
      />
    </div>
  );
}
