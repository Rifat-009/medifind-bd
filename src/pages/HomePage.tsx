import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Droplets,
  MapPin,
  PhoneCall,
  Pill,
  Search,
  Siren,
  Stethoscope,
  TestTube2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FacilityCard } from '@/components/FacilityCard';
import { CorrectionModal } from '@/components/CorrectionModal';
import { LocationControl } from '@/components/LocationControl';
import { BANGLADESH_DIVISIONS, COPY } from '@/i18n/translations';
import { haversineDistanceKm } from '@/lib/utils';
import heroVisualImg from '@/assets/images/medifind_medical_hero_1798576594400.jpg';
import type { Facility } from '@/types/database';

export default function HomePage() {
  const {
    language,
    facilities,
    doctors,
    pharmacies,
    bloodBanks,
    isLiveSupabase,
    userLocation,
  } = useApp();
  const t = COPY[language];
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [division, setDivision] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [reportTarget, setReportTarget] = useState<Facility | null>(null);

  const activeFacilities = useMemo(
    () => facilities.filter((f) => f.is_active),
    [facilities]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (division) params.set('division', division);
    navigate(`/facilities${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const nearbyFacilities = useMemo(() => {
    const withDist = activeFacilities.map((f) => ({
      facility: f,
      distanceKm:
        userLocation && f.latitude !== null && f.longitude !== null
          ? haversineDistanceKm(userLocation.lat, userLocation.lon, f.latitude, f.longitude)
          : null,
    }));
    if (userLocation) {
      withDist.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return withDist.slice(0, 6);
  }, [activeFacilities, userLocation]);

  const recentlyUpdated = useMemo(() => {
    return [...activeFacilities]
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 4);
  }, [activeFacilities]);

  const divisionCounts = useMemo(() => {
    const map = new Map<string, number>();
    activeFacilities.forEach((f) => {
      map.set(f.division, (map.get(f.division) ?? 0) + 1);
    });
    return BANGLADESH_DIVISIONS.map((d) => ({
      ...d,
      count: map.get(d.id) ?? 0,
    }));
  }, [activeFacilities]);

  const categories = [
    {
      title: language === 'bn' ? 'হাসপাতাল' : 'Hospitals',
      subtitle:
        language === 'bn'
          ? 'সরকারি, বেসরকারি ও মেডিকেল কলেজ'
          : 'Government, private & medical colleges',
      icon: Building2,
      to: '/facilities?type=medical_college',
      count: activeFacilities.filter((f) =>
        ['government_hospital', 'private_hospital', 'medical_college', 'specialized'].includes(
          f.facility_type
        )
      ).length,
    },
    {
      title: language === 'bn' ? 'ক্লিনিক' : 'Clinics',
      subtitle:
        language === 'bn'
          ? 'স্থানীয় ও কমিউনিটি ক্লিনিক'
          : 'General & community clinics',
      icon: Activity,
      to: '/facilities?type=clinic',
      count: activeFacilities.filter((f) =>
        ['clinic', 'community_clinic'].includes(f.facility_type)
      ).length,
    },
    {
      title: language === 'bn' ? 'ডায়াগনস্টিক সেন্টার' : 'Diagnostic Centres',
      subtitle:
        language === 'bn'
          ? 'ল্যাব, প্যাথলজি ও ইমেজিং'
          : 'Pathology & imaging centres',
      icon: TestTube2,
      to: '/diagnostics',
      count: activeFacilities.filter((f) => f.facility_type === 'diagnostic_centre').length,
    },
    {
      title: language === 'bn' ? 'ফার্মেসি' : 'Pharmacies',
      subtitle:
        language === 'bn'
          ? 'এলাকাভিত্তিক ফার্মেসি তালিকা'
          : 'Find local pharmacies by area',
      icon: Pill,
      to: '/pharmacies',
      count: pharmacies.length,
    },
    {
      title: language === 'bn' ? 'ডাক্তার' : 'Doctors',
      subtitle:
        language === 'bn'
          ? 'বিশেষত্ব ও হাসপাতাল অনুযায়ী'
          : 'Search by specialty & hospital',
      icon: Stethoscope,
      to: '/doctors',
      count: doctors.length,
    },
    {
      title: language === 'bn' ? 'ব্লাড ব্যাংক ও রক্তদাতা' : 'Blood Bank & Donors',
      subtitle:
        language === 'bn'
          ? 'যাচাইকৃত ব্লাড ব্যাংক ও স্বেচ্ছাসেবী রক্তদাতা'
          : 'Verified blood banks & donor directory',
      icon: Droplets,
      to: '/blood-bank',
      emergency: true,
      count: bloodBanks.length,
    },
    {
      title: language === 'bn' ? 'ইন্টারেক্টিভ ম্যাপ' : 'Interactive Map',
      subtitle:
        language === 'bn'
          ? 'ম্যাপে কাছের হাসপাতাল ও ক্লিনিক দেখুন'
          : 'Explore facilities on OpenStreetMap',
      icon: MapPin,
      to: '/map',
      count: activeFacilities.filter((f) => f.latitude !== null && f.longitude !== null).length,
    },
    {
      title: language === 'bn' ? 'জরুরি সেবা' : 'Emergency Services',
      subtitle:
        language === 'bn'
          ? 'জাতীয় হেল্পলাইন ৯৯৯ ও স্বাস্থ্য বাতায়ন'
          : '999 National Emergency & 16263',
      icon: Siren,
      to: '/emergency',
      emergency: true,
      count: 7,
    },
  ];

  return (
    <div>
      {/* Data Source Mode Banner */}
      {!isLiveSupabase && (
        <div className="bg-[#EEF5FC] border-b border-blue-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
            <p>
              <strong className="font-semibold text-slate-900">{t.dataMode.demoTitle}: </strong>
              {t.dataMode.demoDesc}
            </p>
            <Link
              to="/about"
              className="font-semibold text-[#0B63CE] hover:underline whitespace-nowrap shrink-0"
            >
              {language === 'bn' ? 'তথ্য উৎস জানুন' : 'Learn about sources'}
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-sm font-semibold text-[#0F9D75] mb-3">{t.tagline}</p>
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                  {t.hero.heading}
                </h1>
                <p className="mt-4 text-lg text-slate-600 max-w-2xl leading-relaxed">
                  {t.hero.description}
                </p>
              </div>

              {/* Main Search Form */}
              <form
                onSubmit={handleSearch}
                className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-2.5"
              >
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    aria-label={t.hero.searchPlaceholder}
                    className="w-full h-11 pl-10 pr-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B63CE]"
                  />
                </div>
                <select
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  aria-label="Select division"
                  className="h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#0B63CE] sm:w-44"
                >
                  <option value="">{t.hero.allDivisions}</option>
                  {BANGLADESH_DIVISIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d[language]}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.searchBtn}
                </button>
              </form>

              {/* Geolocation & Quick Links */}
              <div className="space-y-3">
                <LocationControl />
                <Link
                  to="/map"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-[#0B63CE]"
                >
                  <MapPin className="w-4 h-4" />
                  <span>
                    {language === 'bn' ? 'ইন্টারেক্টিভ ম্যাপ খুলুন' : 'Open Interactive Map'}
                  </span>
                </Link>
              </div>
            </div>

            {/* Clean Medical Illustration (no fake hospital photos) */}
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#EEF5FC] aspect-[16/10] flex items-center justify-center">
                {!heroImgFailed ? (
                  <img
                    src={heroVisualImg}
                    alt="Clean isometric medical illustration showing a hospital building with a medical cross, stethoscope, location pin, blood donation drop, ECG wave, and verified health shield"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-8 text-center">
                    <MapPin className="w-10 h-10 text-[#0B63CE] mx-auto mb-3" />
                    <p className="text-sm font-medium text-slate-700">
                      {language === 'bn'
                        ? 'সারা বাংলাদেশের ৮টি বিভাগ জুড়ে স্বাস্থ্যসেবা অনুসন্ধান'
                        : 'Healthcare discovery across all 8 divisions of Bangladesh'}
                    </p>
                  </div>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {language === 'bn'
                  ? 'তথ্য উৎস: ডিজিএইচএস পাবলিক রেজিস্ট্রি ও OpenStreetMap। কোনো ভুয়া হাসপাতালের ছবি ব্যবহার করা হয়নি।'
                  : 'Reference sources: DGHS Public Registry & OpenStreetMap contributors.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Healthcare Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold text-slate-900">{t.sections.categories}</h2>
          <Link
            to="/facilities"
            className="text-sm font-semibold text-[#0B63CE] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            {t.sections.viewAll}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.title}
                to={cat.to}
                className="group bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4 hover:border-[#0B63CE] transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                    cat.emergency
                      ? 'bg-[#FEF2F2] text-[#C81E1E]'
                      : 'bg-[#EEF5FC] text-[#0B63CE]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3
                      className={`text-base font-semibold transition-colors ${
                        cat.emergency
                          ? 'text-[#C81E1E]'
                          : 'text-slate-900 group-hover:text-[#0B63CE]'
                      }`}
                    >
                      {cat.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {cat.count}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{cat.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Nearby Facilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{t.sections.nearby}</h2>
            <p className="text-sm text-slate-600 mt-1">
              {userLocation
                ? language === 'bn'
                  ? 'আপনার বর্তমান অবস্থান থেকে সরলরৈখিক দূরত্ব অনুযায়ী সাজানো।'
                  : 'Sorted by straight-line distance from your current location.'
                : language === 'bn'
                ? 'কাছের কেন্দ্র দেখতে "আমার অবস্থান ব্যবহার করুন" বাটনে ক্লিক করুন।'
                : 'Enable location above to sort by straight-line distance.'}
            </p>
          </div>
          <Link
            to="/facilities"
            className="text-sm font-semibold text-[#0B63CE] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            {t.sections.viewAll}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {nearbyFacilities.map(({ facility, distanceKm }) => (
            <FacilityCard
              key={facility.id}
              facility={facility}
              distanceKm={distanceKm}
              onReport={setReportTarget}
            />
          ))}
        </div>
      </section>

      {/* Browse by Division */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">{t.sections.divisions}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {divisionCounts.map((div) => (
            <Link
              key={div.id}
              to={`/facilities?division=${encodeURIComponent(div.id)}`}
              className="bg-white rounded-xl border border-slate-200 px-4 py-4 hover:border-[#0B63CE] transition-colors flex items-center justify-between gap-2"
            >
              <span className="text-sm font-semibold text-slate-900">{div[language]}</span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {div.count}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Emergency Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="bg-[#FEF2F2] border border-red-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-[#991B1B]">{t.sections.emergencyTitle}</h2>
            <p className="mt-2 text-sm sm:text-base text-red-900/80 leading-relaxed">
              {t.sections.emergencyDesc}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href="tel:999"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-base font-bold text-white bg-[#C81E1E] hover:bg-red-800 transition-colors min-h-[48px] whitespace-nowrap"
            >
              <PhoneCall className="w-5 h-5" />
              <span>{t.sections.call999}</span>
            </a>
            <Link
              to="/emergency"
              className="inline-flex items-center justify-center px-5 py-3.5 rounded-lg text-sm font-semibold text-[#991B1B] bg-white border border-red-200 hover:bg-red-50 transition-colors min-h-[48px] whitespace-nowrap"
            >
              {t.sections.viewEmergency}
            </Link>
          </div>
        </div>
      </section>

      {/* Recently Updated & How it Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6">
          <h2 className="text-xl font-bold text-slate-900 mb-5">{t.sections.recent}</h2>
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {recentlyUpdated.map((f) => (
              <Link
                key={f.id}
                to={`/facilities/${f.id}`}
                className="block p-4 hover:bg-slate-50 transition-colors"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {language === 'bn' && f.name_bn ? f.name_bn : f.name_en}
                </p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {f.district}, {f.division} · {f.source_name}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <h2 className="text-xl font-bold text-slate-900 mb-5">{t.sections.howItWorks}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {t.steps.map((step) => (
              <div
                key={step.num}
                className="bg-white rounded-xl border border-slate-200 p-5"
              >
                <p className="text-sm font-mono font-semibold text-[#0B63CE] mb-1.5">
                  {step.num}
                </p>
                <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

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
