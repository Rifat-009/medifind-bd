import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Calendar, CheckCircle2, LogOut, Trash2, User } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { COPY } from '@/i18n/translations';
import { formatDateBD } from '@/lib/utils';

export default function DashboardPage() {
  const {
    language,
    currentUser,
    signOut,
    updateProfile,
    facilities,
    doctors,
    pharmacies,
    savedItems,
    toggleSavedItem,
    appointments,
    addAppointment,
    toggleAppointmentComplete,
    deleteAppointment,
    submissions,
  } = useApp();
  const t = COPY[language];
  const navigate = useNavigate();

  const [tab, setTab] = useState<'overview' | 'saved' | 'reminders' | 'submissions' | 'profile'>('overview');

  // Profile form state
  const [nameInput, setNameInput] = useState(currentUser?.full_name ?? '');
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone ?? '');
  const [profileSaved, setProfileSaved] = useState(false);

  // Appointment reminder form state
  const [aptTitle, setAptTitle] = useState('');
  const [aptFacilityId, setAptFacilityId] = useState('');
  const [aptDate, setAptDate] = useState('');
  const [aptTime, setAptTime] = useState('09:30');
  const [aptNotes, setAptNotes] = useState('');

  const savedFacilities = useMemo(
    () =>
      savedItems
        .filter((s) => s.item_type === 'facility')
        .map((s) => facilities.find((f) => f.id === s.item_id))
        .filter(Boolean),
    [savedItems, facilities]
  );

  const savedDoctors = useMemo(
    () =>
      savedItems
        .filter((s) => s.item_type === 'doctor')
        .map((s) => doctors.find((d) => d.id === s.item_id))
        .filter(Boolean),
    [savedItems, doctors]
  );

  const savedPharmacies = useMemo(
    () =>
      savedItems
        .filter((s) => s.item_type === 'pharmacy')
        .map((s) => pharmacies.find((p) => p.id === s.item_id))
        .filter(Boolean),
    [savedItems, pharmacies]
  );

  const upcomingAppointments = appointments.filter((a) => a.status === 'upcoming');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ full_name: nameInput.trim(), phone: phoneInput.trim() });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptTitle.trim() || !aptDate) return;
    const fac = facilities.find((f) => f.id === aptFacilityId);
    addAppointment({
      facility_id: fac?.id ?? null,
      facility_name: fac?.name_en ?? 'Not specified',
      title: aptTitle.trim(),
      appointment_date: aptDate,
      appointment_time: aptTime,
      notes: aptNotes.trim(),
    });
    setAptTitle('');
    setAptFacilityId('');
    setAptDate('');
    setAptNotes('');
  };

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">
          {language === 'bn' ? 'ব্যক্তিগত ড্যাশবোর্ড' : 'Personal Dashboard'}
        </h1>
        <p className="text-sm text-slate-600">
          {language === 'bn'
            ? 'আপনার সংরক্ষিত কেন্দ্র, ব্যক্তিগত রিমাইন্ডার এবং সংশোধনী দেখতে সাইন ইন করুন।'
            : 'Sign in to view your saved facilities, appointment reminders, and correction submissions.'}
        </p>
        <Link
          to="/auth"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#0B63CE] text-white text-sm font-semibold hover:bg-[#094FA6]"
        >
          {t.nav.signIn}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {language === 'bn' ? 'ব্যক্তিগত ড্যাশবোর্ড' : 'Personal Dashboard'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {currentUser.full_name} · {currentUser.email}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {currentUser.role === 'admin' && (
            <Link
              to="/admin"
              className="px-4 py-2 rounded-lg text-sm font-semibold border border-[#0B63CE] text-[#0B63CE] bg-[#EEF5FC] hover:bg-blue-100"
            >
              {t.nav.admin}
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4" />
            <span>{language === 'bn' ? 'লগ আউট' : 'Sign out'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {[
          { id: 'overview', label: language === 'bn' ? 'সারসংক্ষেপ' : 'Overview' },
          { id: 'saved', label: `${language === 'bn' ? 'সংরক্ষিত' : 'Saved'} (${savedItems.length})` },
          { id: 'reminders', label: `${language === 'bn' ? 'রিমাইন্ডার' : 'Reminders'} (${appointments.length})` },
          { id: 'submissions', label: `${language === 'bn' ? 'সংশোধনী' : 'Submissions'} (${submissions.length})` },
          { id: 'profile', label: language === 'bn' ? 'প্রোফাইল' : 'Profile' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mt-8">
        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <Bookmark className="w-5 h-5 text-[#0B63CE] mb-2" />
              <p className="text-2xl font-bold tabular-nums text-slate-900">{savedItems.length}</p>
              <p className="text-sm text-slate-600 mt-1">
                {language === 'bn' ? 'সংরক্ষিত প্রতিষ্ঠান ও ডাক্তার' : 'Saved facilities, doctors & pharmacies'}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <Calendar className="w-5 h-5 text-[#0F9D75] mb-2" />
              <p className="text-2xl font-bold tabular-nums text-slate-900">{upcomingAppointments.length}</p>
              <p className="text-sm text-slate-600 mt-1">
                {language === 'bn' ? 'আসন্ন ব্যক্তিগত রিমাইন্ডার' : 'Upcoming personal reminders'}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <User className="w-5 h-5 text-slate-600 mb-2" />
              <p className="text-2xl font-bold tabular-nums text-slate-900">{submissions.length}</p>
              <p className="text-sm text-slate-600 mt-1">
                {language === 'bn' ? 'জমা দেওয়া সংশোধনী' : 'Submitted corrections'}
              </p>
            </div>
          </div>
        )}

        {tab === 'saved' && (
          <div className="space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">
                {language === 'bn' ? 'সংরক্ষিত হাসপাতাল ও কেন্দ্র' : 'Saved Facilities'}
              </h2>
              {savedFacilities.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {language === 'bn' ? 'এখনো কোনো কেন্দ্র সংরক্ষণ করা হয়নি।' : 'No saved facilities yet.'}
                </p>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {savedFacilities.map((f) =>
                    f ? (
                      <div key={f.id} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <Link
                            to={`/facilities/${f.id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-[#0B63CE]"
                          >
                            {f.name_en}
                          </Link>
                          <p className="text-xs text-slate-500 mt-0.5">{f.district}, {f.division}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSavedItem('facility', f.id)}
                          className="text-xs text-[#C81E1E] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">
                {language === 'bn' ? 'সংরক্ষিত ডাক্তার' : 'Saved Doctors'}
              </h2>
              {savedDoctors.length === 0 ? (
                <p className="text-sm text-slate-500">No saved doctors yet.</p>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {savedDoctors.map((d) =>
                    d ? (
                      <div key={d.id} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{d.name}</p>
                          <p className="text-xs text-slate-500">{d.specialty}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSavedItem('doctor', d.id)}
                          className="text-xs text-[#C81E1E] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">
                {language === 'bn' ? 'সংরক্ষিত ফার্মেসি' : 'Saved Pharmacies'}
              </h2>
              {savedPharmacies.length === 0 ? (
                <p className="text-sm text-slate-500">No saved pharmacies yet.</p>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {savedPharmacies.map((p) =>
                    p ? (
                      <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.address}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSavedItem('pharmacy', p.id)}
                          className="text-xs text-[#C81E1E] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'reminders' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleCreateReminder}
              className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {language === 'bn' ? 'নতুন রিমাইন্ডার যোগ করুন' : 'Add Appointment Reminder'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Personal reminder only. Adding a reminder does NOT book or confirm an appointment with a healthcare provider.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={aptTitle}
                  onChange={(e) => setAptTitle(e.target.value)}
                  placeholder="e.g. Cardiology checkup reminder"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facility (optional)</label>
                <select
                  value={aptFacilityId}
                  onChange={(e) => setAptFacilityId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  <option value="">Select facility...</option>
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name_en} ({f.district})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Time</label>
                  <input
                    type="time"
                    value={aptTime}
                    onChange={(e) => setAptTime(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes (avoid sensitive records)</label>
                <textarea
                  rows={2}
                  value={aptNotes}
                  onChange={(e) => setAptNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold"
              >
                Save reminder
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
              {appointments.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No personal reminders saved yet.
                </p>
              ) : (
                appointments.map((apt) => (
                  <div key={apt.id} className="p-4 flex items-start justify-between gap-4">
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          apt.status === 'completed'
                            ? 'line-through text-slate-400'
                            : 'text-slate-900'
                        }`}
                      >
                        {apt.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{apt.facility_name}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 mt-1">
                        {formatDateBD(apt.appointment_date, language)} · {apt.appointment_time} ·{' '}
                        {apt.status}
                      </p>
                      {apt.notes && <p className="text-xs text-slate-500 mt-1">{apt.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleAppointmentComplete(apt.id)}
                        aria-label="Toggle completed"
                        className="p-2 rounded-lg hover:bg-slate-100 text-[#0F9D75]"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAppointment(apt.id)}
                        aria-label="Delete reminder"
                        className="p-2 rounded-lg hover:bg-red-50 text-[#C81E1E]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'submissions' && (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {submissions.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No correction submissions yet.
              </p>
            ) : (
              submissions.map((sub) => (
                <div key={sub.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{sub.target_name}</p>
                    <span className="text-xs font-medium capitalize text-slate-600">{sub.status}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {sub.submission_type.replace('_', ' ')} · {formatDateBD(sub.created_at, language)}
                  </p>
                  <p className="text-sm text-slate-700">{sub.description}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-lg bg-white rounded-xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {language === 'bn' ? 'প্রোফাইল সম্পাদনা' : 'Edit Profile'}
            </h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone (optional)</label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+880..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <p className="text-xs text-slate-500">
              We never collect unnecessary medical records or expose personal contact details publicly.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold"
              >
                Save changes
              </button>
              {profileSaved && (
                <span className="text-xs font-medium text-[#0F9D75]">Profile updated.</span>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
