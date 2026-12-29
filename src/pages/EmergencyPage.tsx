import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, LocateFixed, PhoneCall, ShieldAlert } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { COPY } from '@/i18n/translations';
import { formatDateBD, formatDistance, haversineDistanceKm } from '@/lib/utils';

export default function EmergencyPage() {
  const {
    language,
    emergencyContacts,
    facilities,
    userLocation,
    isLocating,
    requestLocation,
  } = useApp();
  const t = COPY[language];

  const hospitals = useMemo(() => {
    const list = facilities
      .filter(
        (f) =>
          f.is_active &&
          ['medical_college', 'government_hospital', 'specialized'].includes(f.facility_type)
      )
      .map((f) => ({
        facility: f,
        distanceKm:
          userLocation && f.latitude !== null && f.longitude !== null
            ? haversineDistanceKm(userLocation.lat, userLocation.lon, f.latitude, f.longitude)
            : null,
      }));
    if (userLocation) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return list.slice(0, 6);
  }, [facilities, userLocation]);

  const preparedness =
    language === 'bn'
      ? [
          'জরুরি কল করার সময় স্পষ্টভাবে আপনার ঠিকানা, এলাকার নাম এবং কী ঘটেছে তা বলুন।',
          'সম্ভব হলে রোগীর বর্তমান অবস্থা এবং নিকটস্থ পরিচিত ল্যান্ডমার্ক জানান।',
          'জরুরি ফোন নম্বরগুলো (৯৯৯, ১৬২৬৩) পরিবারের বয়স্ক সদস্যদের ফোনে সংরক্ষণ করুন।',
          'হাসপাতালে যাওয়ার আগে প্রয়োজনীয় প্রেসক্রিপশন, জাতীয় পরিচয়পত্র ও পূর্বের রিপোর্ট সাথে রাখুন।',
        ]
      : [
          'When dialing 999, clearly state your exact address, nearby landmark, and the nature of the emergency.',
          'Stay on the line until the dispatcher confirms they have received your location.',
          'Keep official helpline numbers (999 and 16263) saved on phones used by elderly family members.',
          'When safe to travel, bring existing prescriptions, ID, and recent medical records to the hospital.',
        ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Primary 999 Hero Block */}
      <section className="bg-[#FEF2F2] border border-red-200 rounded-xl p-6 sm:p-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#991B1B] mb-3">
              <ShieldAlert className="w-4 h-4" />
              <span>
                {language === 'bn'
                  ? 'সরকারি জরুরি হেল্পলাইন নির্দেশিকা'
                  : 'Official Emergency Information Hub'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#7F1D1D] leading-tight">
              {language === 'bn'
                ? 'বাংলাদেশ জাতীয় জরুরি সেবা: ৯৯৯'
                : 'Bangladesh National Emergency Service: 999'}
            </h1>
            <p className="mt-3 text-base text-red-900/85 leading-relaxed">
              {language === 'bn'
                ? 'গুরুতর চিকিৎসা জরুরি অবস্থা, অ্যাম্বুলেন্স, পুলিশ বা ফায়ার সার্ভিসের জন্য তাৎক্ষণিক ৯৯৯-এ কল করুন। MediFind BD নিজে কোনো জরুরি রেসপন্স বা অ্যাম্বুলেন্স ডিসপ্যাচ সেবা নয়।'
                : 'Call 999 immediately for urgent medical, ambulance, police, or fire emergencies. MediFind BD is an information directory only and is NOT an emergency response service.'}
            </p>
          </div>

          <a
            href="tel:999"
            className="inline-flex items-center justify-center gap-3 px-8 py-5 rounded-xl text-2xl font-bold text-white bg-[#C81E1E] hover:bg-red-800 transition-colors shadow-sm shrink-0 min-h-[64px]"
          >
            <PhoneCall className="w-7 h-7" />
            <span className="tabular-nums">{language === 'bn' ? 'কল করুন ৯৯৯' : 'Call 999'}</span>
          </a>
        </div>
      </section>

      {/* Official Helplines */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {language === 'bn' ? 'সরকারি যাচাইকৃত জরুরি নম্বরসমূহ' : 'Official Government Helplines'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {language === 'bn'
                ? 'কমিউনিটি প্রদত্ত নম্বর থেকে সরকারি হেল্পলাইন আলাদাভাবে চিহ্নিত করা হয়েছে।'
                : 'Official government emergency contacts are strictly separated from community-submitted listings.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {emergencyContacts.map((contact) => (
            <article
              key={contact.id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium text-[#0F9D75] mb-1">
                  {language === 'bn' ? 'সরকারি অফিসিয়াল হেল্পলাইন' : 'Official Government Service'}
                </p>
                <h3 className="text-base font-semibold text-slate-900">
                  {language === 'bn' ? contact.title_bn : contact.title_en}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {language === 'bn' ? contact.coverage_bn : contact.coverage_en}
                </p>
                <p className="text-xs text-slate-500 mt-3">
                  {contact.source_name} · {formatDateBD(contact.last_verified_at, language)}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <a
                  href={`tel:${contact.number}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-bold transition-colors tabular-nums min-h-[44px]"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>{contact.number}</span>
                </a>
                <a
                  href={contact.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-[#0B63CE]"
                >
                  <span>{language === 'bn' ? 'সূত্র' : 'Source'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Nearby Public Hospitals */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {language === 'bn'
                ? 'নিকটস্থ সরকারি ও মেডিকেল কলেজ হাসপাতাল'
                : 'Nearby Public & Medical College Hospitals'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {language === 'bn'
                ? 'জরুরি বিভাগের প্রাপ্যতা সরাসরি কল করে বা হাসপাতালে গিয়ে নিশ্চিত করুন।'
                : 'Always confirm emergency room availability directly with the hospital.'}
            </p>
          </div>
          <button
            type="button"
            onClick={requestLocation}
            disabled={isLocating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#EEF5FC] text-[#0B63CE] hover:bg-blue-100 self-start sm:self-auto"
          >
            <LocateFixed className="w-4 h-4" />
            <span>{userLocation ? t.hero.locationActive : t.hero.useLocation}</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {hospitals.map(({ facility, distanceKm }) => (
            <div
              key={facility.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <Link
                  to={`/facilities/${facility.id}`}
                  className="text-base font-semibold text-slate-900 hover:text-[#0B63CE]"
                >
                  {language === 'bn' && facility.name_bn ? facility.name_bn : facility.name_en}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5">
                  {facility.address}
                  {distanceKm !== null && (
                    <span className="font-mono tabular-nums text-[#0B63CE]">
                      {' '}· {formatDistance(distanceKm, language)}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {facility.phone && (
                  <a
                    href={`tel:${facility.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEF5FC] text-[#0B63CE] text-xs font-semibold tabular-nums"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>{facility.phone}</span>
                  </a>
                )}
                <Link
                  to={`/facilities/${facility.id}`}
                  className="text-xs font-semibold text-slate-700 hover:text-[#0B63CE]"
                >
                  {t.actions.details}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Preparedness */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900 mb-4">
          {language === 'bn' ? 'জরুরি প্রস্তুতির পরামর্শ' : 'Emergency Preparedness Information'}
        </h2>
        <ul className="space-y-2.5 text-sm text-slate-700 list-disc pl-5 leading-relaxed">
          {preparedness.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
