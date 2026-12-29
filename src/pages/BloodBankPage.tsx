import React, { useMemo, useState } from 'react';
import {
  Droplets,
  ExternalLink,
  MapPin,
  PhoneCall,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  BLOOD_GROUPS,
  daysUntilEligible,
  isEligibleToDonate,
} from '@/data/bloodBanks';
import { BANGLADESH_DIVISIONS, getDivisionLabel } from '@/i18n/translations';
import { formatDateBD, safeUrl } from '@/lib/utils';
import type { BloodBank, BloodGroup } from '@/types/database';

const ORG_TYPE_LABELS: Record<BloodBank['organization_type'], { en: string; bn: string }> = {
  red_crescent: { en: 'Bangladesh Red Crescent', bn: 'বাংলাদেশ রেড ক্রিসেন্ট' },
  voluntary_network: { en: 'Voluntary Donor Network', bn: 'স্বেচ্ছাসেবী রক্তদাতা সংগঠন' },
  foundation: { en: 'Blood Foundation', bn: 'ব্লাড ফাউন্ডেশন' },
  hospital_department: { en: 'Hospital Transfusion Dept.', bn: 'হাসপাতাল ট্রান্সফিউশন বিভাগ' },
  police: { en: 'Police Blood Bank', bn: 'পুলিশ ব্লাড ব্যাংক' },
};

export default function BloodBankPage() {
  const {
    language,
    currentUser,
    bloodBanks,
    bloodDonors,
    registerBloodDonor,
    toggleDonorAvailability,
    deleteBloodDonor,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'banks' | 'donors' | 'register'>('banks');

  // Blood bank filter state
  const [bankDivision, setBankDivision] = useState('');
  const [bankOrgType, setBankOrgType] = useState('');
  const [bankQuery, setBankQuery] = useState('');

  // Donor search state
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup | ''>('');
  const [donorDivision, setDonorDivision] = useState('');
  const [donorQuery, setDonorQuery] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(true);

  // Donor registration form state
  const [fullName, setFullName] = useState(currentUser?.full_name ?? '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('');
  const [upazila, setUpazila] = useState('');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [publicConsent, setPublicConsent] = useState(false);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    return bloodBanks.filter((b) => {
      if (bankDivision && b.division !== bankDivision) return false;
      if (bankOrgType && b.organization_type !== bankOrgType) return false;
      if (!q) return true;
      return (
        b.name_en.toLowerCase().includes(q) ||
        b.name_bn.toLowerCase().includes(q) ||
        b.district.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q)
      );
    });
  }, [bloodBanks, bankDivision, bankOrgType, bankQuery]);

  const filteredDonors = useMemo(() => {
    const q = donorQuery.trim().toLowerCase();
    return bloodDonors.filter((d) => {
      if (!d.public_consent) return false;
      if (selectedGroup && d.blood_group !== selectedGroup) return false;
      if (donorDivision && d.division !== donorDivision) return false;
      if (eligibleOnly && (!d.is_available || !isEligibleToDonate(d.last_donation_date))) {
        return false;
      }
      if (!q) return true;
      return (
        d.full_name.toLowerCase().includes(q) ||
        d.district.toLowerCase().includes(q) ||
        d.upazila.toLowerCase().includes(q)
      );
    });
  }, [bloodDonors, selectedGroup, donorDivision, donorQuery, eligibleOnly]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (fullName.trim().length < 2) {
      setFormError(
        language === 'bn' ? 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' : 'Please enter your full name.'
      );
      return;
    }
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    if (cleanPhone.length < 10) {
      setFormError(
        language === 'bn'
          ? 'একটি সঠিক বাংলাদেশি ফোন নম্বর লিখুন।'
          : 'Please enter a valid reachable phone number (e.g. 01XXXXXXXXX).'
      );
      return;
    }
    if (!publicConsent) {
      setFormError(
        language === 'bn'
          ? 'রক্তদাতা হিসেবে নাম ও ফোন নম্বর প্রকাশের সম্মতি দিন।'
          : 'You must give explicit consent before your phone number is listed publicly.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerBloodDonor({
        full_name: fullName,
        blood_group: bloodGroup,
        division,
        district,
        upazila,
        phone: cleanPhone,
        last_donation_date: lastDonationDate || null,
        is_available: isAvailable,
        public_consent: publicConsent,
        notes,
      });
      if (res.error) {
        setFormError(res.error);
      } else {
        setFormSuccess(
          language === 'bn'
            ? 'আপনার তথ্য সফলভাবে রক্তদাতা তালিকায় যুক্ত হয়েছে।'
            : 'Thank you. Your donor profile is now live in the directory.'
        );
        setDistrict('');
        setUpazila('');
        setLastDonationDate('');
        setNotes('');
        setPublicConsent(false);
        setActiveTab('donors');
        setSelectedGroup(bloodGroup);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Banner */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C81E1E] mb-2">
            <Droplets className="w-4 h-4" />
            <span>
              {language === 'bn'
                ? 'বাংলাদেশ ব্লাড ব্যাংক ও স্বেচ্ছাসেবী রক্তদাতা'
                : 'Bangladesh Blood Banks & Donor Directory'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
            {language === 'bn'
              ? 'রক্তের ব্যাংক ও রক্তদাতা খুঁজুন'
              : 'Find Verified Blood Banks & Donors'}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
            {language === 'bn'
              ? 'সারা বাংলাদেশের ৮টি বিভাগের যাচাইকৃত রক্তের ব্যাংক (কোয়ান্টাম, রেড ক্রিসেন্ট, বাঁধন, সন্ধানী, পুলিশ ব্লাড ব্যাংক) ও স্বেচ্ছাসেবী রক্তদাতাদের সাথে সরাসরি যোগাযোগ করুন।'
              : 'Contact 15 verified blood banks and voluntary donor networks across all 8 divisions (Quantum Foundation, Red Crescent, Badhan, Sandhani, Police Blood Bank, BSMMU) or search consented volunteer donors.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#C81E1E] hover:bg-red-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>{language === 'bn' ? 'রক্তদাতা হিসেবে নিবন্ধন' : 'Register as a Donor'}</span>
          </button>
          <a
            href="tel:999"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-red-200 bg-[#FEF2F2] text-[#991B1B] hover:bg-red-100 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <PhoneCall className="w-4 h-4" />
            <span>{language === 'bn' ? 'জরুরি ৯৯৯' : 'Emergency 999'}</span>
          </a>
        </div>
      </section>

      {/* Safety Notice */}
      <div className="bg-[#FFFBEB] border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {language === 'bn'
            ? 'নিরাপত্তা নির্দেশনা: রক্ত গ্রহণের আগে অবশ্যই অনুমোদিত হাসপাতাল বা ব্লাড ব্যাংকে ক্রস-ম্যাচিং ও স্ক্রিনিং পরীক্ষা সম্পন্ন করুন। কোনো ভুয়া বা কাল্পনিক রক্তদাতার নম্বর এখানে রাখা হয়নি।'
            : 'Safety notice: Always complete blood grouping, cross-matching, and mandatory screening through a licensed hospital or DGHS-approved blood bank. MediFind BD never fabricates individual donor names or personal phone numbers.'}
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('banks')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'banks'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {language === 'bn'
            ? `যাচাইকৃত ব্লাড ব্যাংক (${bloodBanks.length})`
            : `Verified Blood Banks (${bloodBanks.length})`}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('donors')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'donors'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {language === 'bn'
            ? `স্বেচ্ছাসেবী রক্তদাতা (${bloodDonors.length})`
            : `Volunteer Donors (${bloodDonors.length})`}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'register'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {language === 'bn' ? 'রক্তদাতা নিবন্ধন' : 'Register as Donor'}
        </button>
      </div>

      {/* TAB 1: VERIFIED BLOOD BANKS */}
      {activeTab === 'banks' && (
        <section className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bankQuery}
                onChange={(e) => setBankQuery(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'ব্লাড ব্যাংক, জেলা বা ঠিকানা খুঁজুন...'
                    : 'Search blood bank, organization, or address...'
                }
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <select
              value={bankDivision}
              onChange={(e) => setBankDivision(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
            >
              <option value="">{language === 'bn' ? 'সকল বিভাগ' : 'All Divisions'}</option>
              {BANGLADESH_DIVISIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d[language]}
                </option>
              ))}
            </select>

            <select
              value={bankOrgType}
              onChange={(e) => setBankOrgType(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
            >
              <option value="">{language === 'bn' ? 'সকল ধরন' : 'All Organizations'}</option>
              {(Object.keys(ORG_TYPE_LABELS) as BloodBank['organization_type'][]).map((key) => (
                <option key={key} value={key}>
                  {ORG_TYPE_LABELS[key][language]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBanks.map((bank) => {
              const webUrl = safeUrl(bank.website);
              return (
                <article
                  key={bank.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-2">
                      <span className="font-semibold text-[#C81E1E]">
                        {ORG_TYPE_LABELS[bank.organization_type][language]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#0F9D75] font-medium">
                        {language === 'bn' ? 'যাচাইকৃত' : 'Verified'}
                      </span>
                    </div>

                    <h2 className="text-base font-semibold text-slate-900 leading-snug">
                      {language === 'bn' ? bank.name_bn : bank.name_en}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {language === 'bn' ? bank.name_en : bank.name_bn}
                    </p>

                    <div className="mt-3 flex items-start gap-2 text-sm text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        {bank.address}
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {bank.district}, {getDivisionLabel(bank.division, language)}
                        </span>
                      </span>
                    </div>

                    {/* Hotlines */}
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                      <p className="text-xs font-medium text-slate-500">
                        {language === 'bn' ? 'হটলাইন / যোগাযোগ:' : 'Official Hotlines:'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {bank.hotlines.map((num) => (
                          <a
                            key={num}
                            href={`tel:${num.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEF2F2] hover:bg-red-100 text-[#991B1B] text-xs font-bold tabular-nums transition-colors"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>{num}</span>
                          </a>
                        ))}
                      </div>
                      {bank.email && (
                        <p className="text-xs text-slate-600 pt-1">
                          Email:{' '}
                          <a href={`mailto:${bank.email}`} className="text-[#0B63CE] hover:underline">
                            {bank.email}
                          </a>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {bank.source_name} · {formatDateBD(bank.last_verified_at, language)}
                    </span>
                    {webUrl && (
                      <a
                        href={webUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B63CE] hover:underline shrink-0"
                      >
                        <span>{language === 'bn' ? 'ওয়েব' : 'Website'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: VOLUNTEER DONOR SEARCH */}
      {activeTab === 'donors' && (
        <section className="space-y-5">
          {formSuccess && (
            <p className="text-sm font-medium text-[#0F9D75] bg-[#ECFDF5] border border-emerald-200 rounded-xl px-4 py-3">
              {formSuccess}
            </p>
          )}

          {/* Blood Group Filter Controls */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">
                {language === 'bn' ? 'রক্তের গ্রুপ নির্বাচন করুন:' : 'Filter by blood group:'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedGroup('')}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                    selectedGroup === ''
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {language === 'bn' ? 'সকল' : 'All'}
                </button>
                {BLOOD_GROUPS.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setSelectedGroup(bg)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                      selectedGroup === bg
                        ? 'bg-[#C81E1E] text-white'
                        : 'bg-slate-100 text-slate-800 hover:bg-red-50 hover:text-[#C81E1E]'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={donorQuery}
                  onChange={(e) => setDonorQuery(e.target.value)}
                  placeholder={language === 'bn' ? 'নাম, জেলা বা উপজেলা...' : 'Name, district, or upazila...'}
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <select
                value={donorDivision}
                onChange={(e) => setDonorDivision(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="">{language === 'bn' ? 'সকল বিভাগ' : 'All Divisions'}</option>
                {BANGLADESH_DIVISIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d[language]}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={eligibleOnly}
                  onChange={(e) => setEligibleOnly(e.target.checked)}
                  className="rounded border-slate-300 text-[#C81E1E]"
                />
                <span>
                  {language === 'bn'
                    ? 'শুধু রক্তদানে প্রস্তুত ও ৯০+ দিন অতিক্রান্ত'
                    : 'Available & eligible only (90+ days)'}
                </span>
              </label>
            </div>
          </div>

          {filteredDonors.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-4">
              <Droplets className="w-8 h-8 text-[#C81E1E] mx-auto" />
              <div className="max-w-xl mx-auto space-y-1.5">
                <h2 className="text-lg font-semibold text-slate-900">
                  {language === 'bn'
                    ? 'কোনো নিবন্ধিত ব্যক্তিগত রক্তদাতা এখনো পাওয়া যায়নি'
                    : 'No consenting volunteer donors match this filter yet'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {language === 'bn'
                    ? 'জরুরি রক্তের প্রয়োজনে অনুগ্রহ করে আমাদের যাচাইকৃত ব্লাড ব্যাংকগুলোতে (কোয়ান্টাম, রেড ক্রিসেন্ট, বাঁধন, সন্ধানী) সরাসরি কল করুন। কোনো ভুয়া বা কাল্পনিক ফোন নম্বর এখানে দেওয়া হয়নি।'
                    : 'For urgent blood needs right now, please call our 15 verified blood banks directly (Quantum Foundation, Red Crescent, Badhan, Sandhani, Police Blood Bank). Real volunteer profiles appear here only after real people register with explicit consent.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('banks')}
                  className="px-5 py-2.5 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold"
                >
                  {language === 'bn' ? 'যাচাইকৃত ব্লাড ব্যাংক দেখুন' : 'Call Verified Blood Banks'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="px-5 py-2.5 rounded-lg border border-[#C81E1E] text-[#C81E1E] hover:bg-red-50 text-sm font-semibold"
                >
                  {language === 'bn' ? 'প্রথম রক্তদাতা হন' : 'Register as a Donor'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDonors.map((donor) => {
                const eligible = isEligibleToDonate(donor.last_donation_date);
                const waitDays = daysUntilEligible(donor.last_donation_date);
                const canManage =
                  currentUser?.role === 'admin' ||
                  (currentUser && donor.user_id === currentUser.id) ||
                  !donor.user_id;

                return (
                  <article
                    key={donor.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {donor.full_name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {donor.upazila ? `${donor.upazila}, ` : ''}
                            {donor.district}, {getDivisionLabel(donor.division, language)}
                          </p>
                        </div>
                        <span className="text-xl font-bold font-mono text-[#C81E1E] tabular-nums shrink-0">
                          {donor.blood_group}
                        </span>
                      </div>

                      <p className="mt-3 text-xs font-medium">
                        {donor.is_available && eligible ? (
                          <span className="text-[#0F9D75]">
                            {language === 'bn' ? 'রক্তদানে প্রস্তুত' : 'Available & eligible'}
                          </span>
                        ) : !eligible ? (
                          <span className="text-[#B45309] tabular-nums">
                            {language === 'bn'
                              ? `${waitDays} দিন পর পুনরায় রক্ত দিতে পারবেন`
                              : `Cooling period (${waitDays} days remaining)`}
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            {language === 'bn' ? 'সাময়িকভাবে অনুপলব্ধ' : 'Temporarily unavailable'}
                          </span>
                        )}
                      </p>

                      {donor.last_donation_date && (
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {language === 'bn' ? 'সর্বশেষ রক্তদান: ' : 'Last donation: '}
                          {formatDateBD(donor.last_donation_date, language)}
                        </p>
                      )}
                      {donor.notes && (
                        <p className="text-xs text-slate-600 mt-2">{donor.notes}</p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <a
                        href={`tel:${donor.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C81E1E] hover:bg-red-800 text-white text-xs font-bold tabular-nums"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{donor.phone}</span>
                      </a>

                      {canManage && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleDonorAvailability(donor.id)}
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >
                            {donor.is_available ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBloodDonor(donor.id)}
                            aria-label="Remove donor profile"
                            className="p-1.5 rounded-md text-[#C81E1E] hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: REGISTER AS VOLUNTEER DONOR */}
      {activeTab === 'register' && (
        <section className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">
            {language === 'bn' ? 'স্বেচ্ছাসেবী রক্তদাতা নিবন্ধন' : 'Register as a Volunteer Blood Donor'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {language === 'bn'
              ? 'স্বেচ্ছায় রক্ত দিয়ে মানুষের জীবন বাঁচাতে সাহায্য করুন। আপনার সম্মতি ছাড়া আপনার নম্বর প্রকাশ করা হয় না।'
              : 'Share your blood group and reachable phone number so patients in need can contact you directly. Your listing requires explicit public consent.'}
          </p>

          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'পূর্ণ নাম *' : 'Full name *'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'রক্তের গ্রুপ *' : 'Blood group *'}
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'বিভাগ *' : 'Division *'}
                </label>
                <select
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  {BANGLADESH_DIVISIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d[language]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'জেলা *' : 'District *'}
                </label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={language === 'bn' ? 'যেমন: ঢাকা, চট্টগ্রাম' : 'e.g. Dhaka, Sylhet'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'উপজেলা / এলাকা' : 'Upazila / Area'}
                </label>
                <input
                  type="text"
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  placeholder={language === 'bn' ? 'যেমন: ধানমন্ডি, মিরপুর' : 'e.g. Dhanmondi, Mirpur'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'মোবাইল নম্বর *' : 'Contact phone *'}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'bn' ? 'সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক)' : 'Last donation date (optional)'}
                </label>
                <input
                  type="date"
                  value={lastDonationDate}
                  onChange={(e) => setLastDonationDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F9D75]"
                />
                <span>
                  {language === 'bn'
                    ? 'আমি বর্তমানে রক্তদানে প্রস্তুত'
                    : 'I am currently available to donate'}
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {language === 'bn' ? 'সংক্ষিপ্ত মন্তব্য (ঐচ্ছিক)' : 'Preferred hours / notes (optional)'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'যেমন: সকাল ৯টা–রাত ৯টার মধ্যে কল করুন'
                    : 'e.g. Call between 9 AM and 9 PM'
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              <input
                type="checkbox"
                checked={publicConsent}
                onChange={(e) => setPublicConsent(e.target.checked)}
                className="rounded border-slate-300 text-[#C81E1E] mt-0.5"
              />
              <span className="leading-relaxed">
                {language === 'bn'
                  ? 'আমি স্বেচ্ছায় আমার নাম, রক্তের গ্রুপ, এলাকা ও মোবাইল নম্বর জরুরি প্রয়োজনে মানুষের সাথে যোগাযোগের জন্য MediFind BD ডিরেক্টরিতে প্রকাশ করতে সম্মতি দিচ্ছি।'
                  : 'I voluntarily consent to display my name, blood group, location, and phone number in the MediFind BD donor directory so patients can contact me for blood donation.'}
              </span>
            </label>

            {formError && <p className="text-xs font-medium text-[#C81E1E]">{formError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-[#C81E1E] hover:bg-red-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : language === 'bn'
                ? 'নিবন্ধন সম্পন্ন করুন'
                : 'Submit donor profile'}
            </button>
          </form>
        </section>
      )}

      {/* Eligibility Information */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-slate-900 mb-3">
          {language === 'bn' ? 'রক্তদানের সাধারণ যোগ্যতা' : 'Standard Blood Donation Guidelines'}
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm text-slate-700 list-disc pl-5 leading-relaxed">
          <li>
            {language === 'bn'
              ? 'সাধারণত বয়স ১৮–৬০ বছর এবং ওজন কমপক্ষে ৫০ কেজি।'
              : 'Typical age range: 18–60 years; minimum weight ~50 kg.'}
          </li>
          <li>
            {language === 'bn'
              ? 'দুইবার পূর্ণ রক্তদানের মধ্যে কমপক্ষে ৩–৪ মাস (৯০–১২০ দিন) বিরতি।'
              : 'Recommended interval: 3–4 months (90–120 days) between whole blood donations.'}
          </li>
          <li>
            {language === 'bn'
              ? 'রক্তদানের আগে চিকিৎসক বা ব্লাড ব্যাংকের প্রাথমিক স্বাস্থ্য পরীক্ষা আবশ্যক।'
              : 'Final eligibility is always confirmed by a licensed physician or blood bank.'}
          </li>
          <li>
            {language === 'bn'
              ? 'কোনো রোগী বা পরিবারের কাছ থেকে রক্তের বিনিময়ে অর্থ দাবি করা অনৈতিক ও বিপজ্জনক।'
              : 'Voluntary blood donation is free; always use licensed hospitals for safe cross-matching.'}
          </li>
        </ul>
      </section>
    </div>
  );
}
