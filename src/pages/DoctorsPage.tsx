import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Building2,
  Clock,
  ExternalLink,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CorrectionModal } from '@/components/CorrectionModal';
import { OsmSyncBar } from '@/components/OsmSyncBar';
import { OFFICIAL_DOCTOR_PORTALS } from '@/data/seedData';
import { DISEASE_CATEGORIES, REGIONAL_DOCTOR_HOTLINES } from '@/data/verifiedDoctors';
import { BANGLADESH_DIVISIONS, COPY, VERIFICATION_LABELS } from '@/i18n/translations';
import { cn, formatDateBD, safeUrl } from '@/lib/utils';
import type { Doctor } from '@/types/database';

export default function DoctorsPage() {
  const { language, doctors, isItemSaved, toggleSavedItem } = useApp();
  const t = COPY[language];

  const [query, setQuery] = useState('');
  const [selectedDisease, setSelectedDisease] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [division, setDivision] = useState('');
  const [reportTarget, setReportTarget] = useState<Doctor | null>(null);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty))).sort(),
    [doctors]
  );

  const activeDisease = useMemo(
    () => DISEASE_CATEGORIES.find((c) => c.id === selectedDisease) ?? null,
    [selectedDisease]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((d) => {
      if (specialty && d.specialty !== specialty) return false;
      if (division && d.division !== division) return false;
      if (activeDisease) {
        const matchesSpec = activeDisease.specialties.includes(d.specialty);
        const matchesDisease = d.diseases?.some((dis) =>
          activeDisease.keywords.some((kw) => dis.toLowerCase().includes(kw.toLowerCase()))
        );
        if (!matchesSpec && !matchesDisease) return false;
      }
      if (!q) return true;
      const matchingDiseaseCategory = DISEASE_CATEGORIES.some(
        (cat) =>
          (cat.specialties.includes(d.specialty) ||
            d.diseases?.some((dis) =>
              cat.keywords.some((kw) => dis.toLowerCase().includes(kw.toLowerCase()))
            )) &&
          (cat.label_en.toLowerCase().includes(q) ||
            cat.label_bn.toLowerCase().includes(q) ||
            cat.keywords.some((kw) => kw.toLowerCase().includes(q)))
      );
      return (
        matchingDiseaseCategory ||
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        (d.designation?.toLowerCase().includes(q) ?? false) ||
        (d.diseases?.some((dis) => dis.toLowerCase().includes(q)) ?? false) ||
        d.affiliated_facility_name.toLowerCase().includes(q) ||
        (d.chamber_address?.toLowerCase().includes(q) ?? false) ||
        d.district.toLowerCase().includes(q)
      );
    });
  }, [doctors, query, specialty, division, activeDisease]);

  const clearFilters = () => {
    setQuery('');
    setSelectedDisease('');
    setSpecialty('');
    setDivision('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900">
          {language === 'bn' ? 'যাচাইকৃত ডাক্তার ও চেম্বার ডিরেক্টরি' : 'Verified Doctors & Chambers'}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
          {language === 'bn'
            ? 'রোগ বা উপসর্গ অনুযায়ী বাংলাদেশের প্রধান হাসপাতালের যাচাইকৃত বিশেষজ্ঞ ডাক্তার, চেম্বারের ঠিকানা এবং অফিসিয়াল সিরিয়াল হটলাইন খুঁজুন। কোনো কাল্পনিক নাম বা ভুয়া বিএমডিসি নম্বর ব্যবহার করা হয়নি।'
            : 'Find verified specialist doctors across Bangladesh by disease, symptom, or department — complete with official chamber addresses, published schedules, and direct appointment hotlines. No fabricated names or BMDC numbers are listed.'}
        </p>
      </div>

      {/* Disease / Condition Quick Finder */}
      <section className="mt-7">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {language === 'bn' ? 'রোগ বা সমস্যা অনুযায়ী ডাক্তার খুঁজুন' : 'Find Specialist by Disease or Condition'}
          </h2>
          {selectedDisease && (
            <button
              type="button"
              onClick={() => setSelectedDisease('')}
              className="text-xs font-medium text-[#0B63CE] hover:underline"
            >
              {language === 'bn' ? 'সব রোগ দেখুন' : 'Show all conditions'}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {DISEASE_CATEGORIES.map((cat) => {
            const active = selectedDisease === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedDisease(active ? '' : cat.id);
                  setSpecialty('');
                }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap',
                  active
                    ? 'bg-[#0B63CE] text-white border-[#0B63CE]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#0B63CE] hover:text-[#0B63CE]'
                )}
              >
                {language === 'bn' ? cat.label_bn : cat.label_en}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="mt-6 bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              language === 'bn'
                ? 'রোগ (যেমন ডায়াবেটিস, হৃদরোগ, জ্বর), ডাক্তার বা হাসপাতাল লিখুন...'
                : 'Search disease (e.g. diabetes, heart, stroke, fever), doctor, or hospital...'
            }
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:border-[#0B63CE]"
          />
        </div>
        <select
          value={specialty}
          onChange={(e) => {
            setSpecialty(e.target.value);
            if (e.target.value) setSelectedDisease('');
          }}
          aria-label="Filter by specialty"
          className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
        >
          <option value="">{language === 'bn' ? 'সকল বিভাগ / বিশেষত্ব' : 'All Specialties'}</option>
          {specialties.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={division}
          onChange={(e) => setDivision(e.target.value)}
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
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600 tabular-nums">
          {language === 'bn'
            ? `${filtered.length} জন যাচাইকৃত ডাক্তার ও চেম্বার পাওয়া গেছে`
            : `Showing ${filtered.length} verified specialist doctor(s) & chamber(s)`}
        </p>
        {(query || selectedDisease || specialty || division) && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[#0B63CE] hover:underline"
          >
            {t.actions.clearFilters}
          </button>
        )}
      </div>

      {/* Doctor Cards */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              {language === 'bn'
                ? 'এই ফিল্টারে কোনো ডাক্তার পাওয়া যায়নি। নিচে বিভাগীয় হটলাইন বা হাসপাতালের অফিসিয়াল পোর্টাল দেখুন।'
                : 'No doctors match this filter. Try clearing filters or contact the regional desks and official hospital portals below.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B63CE] text-white hover:bg-[#094FA6]"
            >
              {t.actions.clearFilters}
            </button>
          </div>
        ) : (
          filtered.map((doc) => {
            const saved = isItemSaved('doctor', doc.id);
            const telHref = doc.phone ? safeUrl(`tel:${doc.phone.replace(/\s+/g, '')}`) : null;
            const sourceHref = safeUrl(doc.source_url);
            return (
              <article
                key={doc.id}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-2">
                    <span className="font-semibold text-[#0B63CE]">{doc.specialty}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        doc.verification_status === 'verified'
                          ? 'text-[#0F9D75] font-medium'
                          : 'text-[#B45309] font-medium'
                      }
                    >
                      {VERIFICATION_LABELS[doc.verification_status][language]}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {doc.name}
                  </h3>

                  {doc.designation && (
                    <p className="text-xs font-medium text-slate-600 mt-1">{doc.designation}</p>
                  )}

                  {doc.qualifications && (
                    <p className="text-xs text-slate-700 mt-1.5 flex items-start gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0F9D75] shrink-0 mt-0.5" />
                      <span>{doc.qualifications}</span>
                    </p>
                  )}

                  {doc.diseases && doc.diseases.length > 0 && (
                    <p className="text-xs text-slate-500 mt-2">
                      <span className="font-medium text-slate-700">
                        {language === 'bn' ? 'চিকিৎসা বিষয়: ' : 'Covers: '}
                      </span>
                      {doc.diseases.slice(0, 5).join(', ')}
                    </p>
                  )}

                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <p className="flex items-start gap-2">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      {doc.facility_id ? (
                        <Link
                          to={`/facilities/${doc.facility_id}`}
                          className="text-slate-900 hover:text-[#0B63CE] font-medium"
                        >
                          {doc.affiliated_facility_name}
                        </Link>
                      ) : (
                        <span className="text-slate-900 font-medium">{doc.affiliated_facility_name}</span>
                      )}
                    </p>

                    {doc.chamber_address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{doc.chamber_address}</span>
                      </p>
                    )}

                    {doc.visiting_hours && (
                      <p className="flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{doc.visiting_hours}</span>
                      </p>
                    )}
                  </div>

                  {telHref && (
                    <a
                      href={telHref}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6] transition-colors tabular-nums"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>
                        {language === 'bn' ? `অ্যাপয়েন্টমেন্ট: ${doc.phone}` : `Call to book: ${doc.phone}`}
                      </span>
                    </a>
                  )}

                  <p className="mt-3 text-xs text-slate-500">
                    {sourceHref ? (
                      <a
                        href={sourceHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#0B63CE] hover:underline"
                      >
                        {doc.source_name}
                      </a>
                    ) : (
                      doc.source_name
                    )}
                    {' · '}
                    {formatDateBD(doc.last_verified_at, language)}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setReportTarget(doc)}
                    className="text-xs font-medium text-slate-600 hover:text-[#0B63CE]"
                  >
                    {t.actions.report}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSavedItem('doctor', doc.id)}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                      saved ? 'bg-[#EEF5FC] text-[#0B63CE]' : 'text-slate-600 hover:bg-slate-100'
                    )}
                  >
                    <Bookmark className={cn('w-3.5 h-3.5', saved && 'fill-current')} />
                    <span>{saved ? t.actions.saved : t.actions.save}</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Regional Branch Appointment Desks (All Divisions outside Dhaka) */}
      <section className="mt-12 pt-8 border-t border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          {language === 'bn'
            ? 'বিভাগীয় শহরগুলোর ডাক্তার সিরিয়াল হটলাইন'
            : 'Regional Division Doctor Appointment Desks'}
        </h2>
        <p className="text-sm text-slate-600 mt-1 mb-4">
          {language === 'bn'
            ? 'ঢাকার বাইরে রাজশাহী, খুলনা, বরিশাল, রংপুর, ময়মনসিংহ, চট্টগ্রাম ও সিলেটের যাচাইকৃত সিরিয়াল হটলাইন।'
            : 'Direct verified appointment desks for specialist doctors in Chattogram, Sylhet, Rajshahi, Khulna, Barishal, Rangpur, and Mymensingh.'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {REGIONAL_DOCTOR_HOTLINES.map((desk) => (
            <div
              key={desk.id}
              className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-[#0F9D75]">{desk.division}</p>
                <p className="text-sm font-semibold text-slate-900 mt-1 leading-snug">
                  {desk.center_name}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <a
                  href={`tel:${desk.phone}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B63CE] hover:underline tabular-nums"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{desk.phone}</span>
                </a>
                <a
                  href={desk.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-slate-500 hover:text-[#0B63CE]"
                  aria-label={`Open ${desk.center_name} portal`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Real Hospital Doctor Portals */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">
          {language === 'bn'
            ? 'প্রধান হাসপাতালের অফিসিয়াল ডাক্তার ডিরেক্টরি পোর্টাল'
            : 'Official Hospital Doctor-Finder Portals'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {OFFICIAL_DOCTOR_PORTALS.map((portal) => (
            <div
              key={portal.id}
              className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#0F9D75] font-medium">
                  {language === 'bn' ? 'অফিসিয়াল পোর্টাল' : 'Official Portal'} · {portal.district}
                </p>
                <Link
                  to={`/facilities/${portal.facility_id}`}
                  className="block text-sm font-semibold text-slate-900 hover:text-[#0B63CE] mt-1 leading-snug"
                >
                  {portal.hospital_name}
                </Link>
                <p className="text-xs text-slate-600 mt-1 tabular-nums">
                  {language === 'bn' ? 'হটলাইন: ' : 'Hotline: '}
                  <a href={`tel:${portal.hotline}`} className="font-medium text-[#0B63CE] hover:underline">
                    {portal.hotline}
                  </a>
                </p>
              </div>
              <a
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B63CE] hover:underline"
              >
                <span>{language === 'bn' ? 'সম্পূর্ণ ডাক্তার তালিকা' : 'Browse full directory'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-10">
        <OsmSyncBar defaultDivision={division || 'Dhaka'} />
      </div>

      <CorrectionModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="doctor"
        targetId={reportTarget?.id ?? null}
        targetName={reportTarget?.name ?? ''}
      />
    </div>
  );
}
