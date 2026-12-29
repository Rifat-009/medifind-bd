import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CalendarPlus,
  ExternalLink,
  Flag,
  Globe,
  MapPin,
  Phone,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CorrectionModal } from '@/components/CorrectionModal';
import {
  COPY,
  FACILITY_TYPE_LABELS,
  getDivisionLabel,
  OWNERSHIP_LABELS,
  VERIFICATION_LABELS,
} from '@/i18n/translations';
import {
  buildDirectionsUrl,
  buildGoogleMapsDirectionsUrl,
  formatBDT,
  formatDateBD,
  formatDistance,
  haversineDistanceKm,
  safeUrl,
} from '@/lib/utils';

const LeafletMap = lazy(() => import('@/components/LeafletMap'));

export default function FacilityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    language,
    facilities,
    services,
    doctors,
    userLocation,
    isItemSaved,
    toggleSavedItem,
    addAppointment,
  } = useApp();
  const t = COPY[language];

  const facility = useMemo(() => facilities.find((f) => f.id === id), [facilities, id]);
  const [reportOpen, setReportOpen] = useState(false);
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('10:00');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderSaved, setReminderSaved] = useState(false);

  if (!facility) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          {language === 'bn' ? 'স্বাস্থ্যসেবা কেন্দ্র পাওয়া যায়নি' : 'Facility not found'}
        </h1>
        <Link
          to="/facilities"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#0B63CE] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'bn' ? 'ডিরেক্টরিতে ফিরে যান' : 'Back to directory'}</span>
        </Link>
      </div>
    );
  }

  const saved = isItemSaved('facility', facility.id);
  const facilityServices = services.filter((s) => s.facility_id === facility.id);
  const affiliatedDoctors = doctors.filter((d) => d.facility_id === facility.id);
  const distKm =
    userLocation && facility.latitude !== null && facility.longitude !== null
      ? haversineDistanceKm(userLocation.lat, userLocation.lon, facility.latitude, facility.longitude)
      : null;

  const telHref = facility.phone ? safeUrl(`tel:${facility.phone.replace(/\s+/g, '')}`) : null;
  const webHref = safeUrl(facility.website);
  const srcHref = safeUrl(facility.source_url);

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderDate) return;
    addAppointment({
      facility_id: facility.id,
      facility_name: facility.name_en,
      title: reminderTitle.trim() || `Visit: ${facility.name_en}`,
      appointment_date: reminderDate,
      appointment_time: reminderTime,
      notes: 'Personal reminder added from facility detail page.',
    });
    setReminderSaved(true);
    setReminderTitle('');
    setReminderDate('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/facilities"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B63CE] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{language === 'bn' ? 'সকল কেন্দ্র' : 'All facilities'}</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
              <span className="font-semibold text-[#0B63CE]">
                {FACILITY_TYPE_LABELS[facility.facility_type][language]}
              </span>
              <span aria-hidden="true">·</span>
              <span>{OWNERSHIP_LABELS[facility.ownership]?.[language] ?? facility.ownership}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  facility.verification_status === 'verified'
                    ? 'text-[#0F9D75] font-medium'
                    : 'text-[#B45309] font-medium'
                }
              >
                {VERIFICATION_LABELS[facility.verification_status][language]}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
              {language === 'bn' && facility.name_bn ? facility.name_bn : facility.name_en}
            </h1>
            {facility.name_bn && (
              <p className="text-base text-slate-600 mt-1">
                {language === 'bn' ? facility.name_en : facility.name_bn}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-sm text-slate-700">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-900">
                    {facility.address || `${facility.upazila}, ${facility.district}`}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {facility.upazila ? `${facility.upazila}, ` : ''}
                    {facility.district}, {getDivisionLabel(facility.division, language)}
                  </p>
                  {distKm !== null && (
                    <p className="text-xs font-mono tabular-nums text-[#0B63CE] mt-1">
                      {formatDistance(distKm, language)}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  {telHref ? (
                    <a
                      href={telHref}
                      className="font-medium text-[#0B63CE] hover:underline tabular-nums"
                    >
                      {facility.phone}
                    </a>
                  ) : (
                    <span className="text-slate-500">
                      {language === 'bn'
                        ? 'যাচাইকৃত ফোন নম্বর নেই'
                        : 'No verified phone number recorded'}
                    </span>
                  )}
                </div>
                {webHref && (
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                    <a
                      href={webHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0B63CE] hover:underline truncate"
                    >
                      {facility.website}
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => toggleSavedItem('facility', facility.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  saved
                    ? 'bg-[#EEF5FC] text-[#0B63CE]'
                    : 'bg-[#0B63CE] text-white hover:bg-[#094FA6]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                <span>{saved ? t.actions.saved : t.actions.save}</span>
              </button>

              {facility.latitude !== null && facility.longitude !== null && (
                <>
                  <a
                    href={buildDirectionsUrl(facility.latitude, facility.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{t.actions.directions}</span>
                  </a>
                  <a
                    href={buildGoogleMapsDirectionsUrl(facility.latitude, facility.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{t.actions.googleDirections}</span>
                  </a>
                </>
              )}

              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Flag className="w-4 h-4" />
                <span>{t.actions.report}</span>
              </button>
            </div>
          </div>

          {/* Embedded Map */}
          {facility.latitude !== null && facility.longitude !== null && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  {language === 'bn' ? 'ম্যাপে অবস্থান' : 'Map Location'}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {facility.latitude.toFixed(4)}°N, {facility.longitude.toFixed(4)}°E
                </span>
              </div>
              <Suspense
                fallback={
                  <div className="h-[320px] rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-500">
                    Loading map...
                  </div>
                }
              >
                <LeafletMap
                  facilities={[facility]}
                  userLocation={userLocation}
                  selectedFacilityId={facility.id}
                  language={language}
                  heightClass="h-[320px]"
                  zoom={14}
                  center={[facility.latitude, facility.longitude]}
                />
              </Suspense>
              <p className="text-xs text-slate-500 mt-2">
                {language === 'bn'
                  ? 'সরলরৈখিক দূরত্ব দেখানো হয়েছে; লাইভ রাস্তার সময় বা ট্রাফিক তথ্য দেওয়া হয় না।'
                  : 'Only straight-line distance is computed locally. Use external links for road routing.'}
              </p>
            </div>
          )}

          {/* Services */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              {language === 'bn' ? 'উল্লিখিত সেবাসমূহ' : 'Recorded Services'}
            </h2>
            {facilityServices.length === 0 ? (
              <p className="text-sm text-slate-500">
                {language === 'bn'
                  ? 'এই কেন্দ্রের জন্য এখনো যাচাইকৃত সেবার তালিকা যুক্ত হয়নি।'
                  : 'No verified service list has been recorded for this facility yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {facilityServices.map((srv) => (
                  <div key={srv.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{srv.service_name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {VERIFICATION_LABELS[srv.verification_status][language]} ·{' '}
                        {formatDateBD(srv.last_verified_at, language)}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-600">
                      {srv.confirmed_price_bdt !== null
                        ? formatBDT(srv.confirmed_price_bdt, language)
                        : language === 'bn'
                        ? 'মূল্য নিশ্চিত নয়'
                        : 'Price not confirmed'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Affiliated Doctors */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              {language === 'bn' ? 'সংশ্লিষ্ট ডাক্তার তালিকা' : 'Associated Doctor Records'}
            </h2>
            {affiliatedDoctors.length === 0 ? (
              <p className="text-sm text-slate-500">
                {language === 'bn'
                  ? 'যাচাইকৃত কোনো ডাক্তারের তথ্য এখনো যুক্ত হয়নি।'
                  : 'No verified doctor profiles linked to this facility yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {affiliatedDoctors.map((doc) => (
                  <div key={doc.id} className="py-3">
                    <p className="text-sm font-semibold text-slate-900">{doc.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {doc.specialty} · {VERIFICATION_LABELS[doc.verification_status][language]}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Source Attribution */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-sm">
            <h2 className="text-base font-semibold text-slate-900">
              {language === 'bn' ? 'তথ্য উৎস ও যাচাই' : 'Source & Verification'}
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{language === 'bn' ? 'আইডি:' : 'Record ID:'}</dt>
                <dd className="font-mono text-slate-800">{facility.id}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{language === 'bn' ? 'অবস্থা:' : 'Status:'}</dt>
                <dd className="font-medium text-slate-900">
                  {VERIFICATION_LABELS[facility.verification_status][language]}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{language === 'bn' ? 'সর্বশেষ যাচাই:' : 'Last verified:'}</dt>
                <dd className="tabular-nums text-slate-800">
                  {formatDateBD(facility.last_verified_at, language)}
                </dd>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <dt className="text-slate-500 mb-1">{language === 'bn' ? 'উৎস:' : 'Source:'}</dt>
                <dd className="text-slate-800 font-medium">{facility.source_name}</dd>
                {srcHref && (
                  <a
                    href={srcHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#0B63CE] hover:underline mt-1"
                  >
                    <span>{language === 'bn' ? 'মূল উৎস দেখুন' : 'View reference source'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </dl>
          </div>

          {/* Personal Appointment Reminder */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-2">
              <CalendarPlus className="w-4 h-4 text-[#0B63CE]" />
              <h2 className="text-base font-semibold text-slate-900">
                {language === 'bn' ? 'ব্যক্তিগত রিমাইন্ডার' : 'Personal Reminder'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              {language === 'bn'
                ? 'এটি কেবল আপনার ব্যক্তিগত রিমাইন্ডার। এটি হাসপাতালের কোনো নিশ্চিত বুকিং নয়।'
                : 'Saves a personal reminder to your dashboard only. It does not book or confirm an appointment with the facility.'}
            </p>
            {reminderSaved ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#0F9D75]">
                  {language === 'bn'
                    ? 'রিমাইন্ডার ড্যাশবোর্ডে সংরক্ষিত হয়েছে।'
                    : 'Reminder saved to your dashboard.'}
                </p>
                <Link
                  to="/dashboard"
                  className="text-xs font-semibold text-[#0B63CE] hover:underline"
                >
                  {language === 'bn' ? 'ড্যাশবোর্ডে দেখুন' : 'Open Dashboard'}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleAddReminder} className="space-y-3">
                <input
                  type="text"
                  value={reminderTitle}
                  onChange={(e) => setReminderTitle(e.target.value)}
                  placeholder={language === 'bn' ? 'শিরোনাম (যেমন: ফলো-আপ ভিজিট)' : 'Title (e.g. Follow-up checkup)'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={reminderDate}
                    onChange={(e) => setReminderDate(e.target.value)}
                    className="h-9 px-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="h-9 px-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-xs font-semibold transition-colors"
                >
                  {language === 'bn' ? 'রিমাইন্ডার সংরক্ষণ করুন' : 'Save reminder'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      <CorrectionModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="facility"
        targetId={facility.id}
        targetName={facility.name_en}
      />
    </div>
  );
}
