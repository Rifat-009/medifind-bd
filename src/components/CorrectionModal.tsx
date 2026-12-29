import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { COPY } from '@/i18n/translations';
import type { SubmissionType } from '@/types/database';

interface CorrectionModalProps {
  open: boolean;
  onClose: () => void;
  targetType: 'facility' | 'doctor' | 'pharmacy' | 'diagnostic';
  targetId: string | null;
  targetName: string;
}

const SUBMISSION_OPTIONS: { value: SubmissionType; en: string; bn: string }[] = [
  { value: 'incorrect_phone', en: 'Missing or incorrect phone number', bn: 'ফোন নম্বর নেই বা ভুল' },
  { value: 'incorrect_address', en: 'Incorrect address', bn: 'ভুল ঠিকানা' },
  { value: 'incorrect_location', en: 'Wrong map pin / coordinates', bn: 'ম্যাপের অবস্থান ভুল' },
  { value: 'outdated_service', en: 'Outdated service information', bn: 'পুরোনো সেবার তথ্য' },
  { value: 'closed_facility', en: 'Facility closed or moved', bn: 'কেন্দ্র বন্ধ বা স্থানান্তরিত' },
  { value: 'new_facility', en: 'Suggest a new verified listing', bn: 'নতুন তথ্য যোগ করার প্রস্তাব' },
  { value: 'other', en: 'Other update', bn: 'অন্যান্য সংশোধন' },
];

export function CorrectionModal({
  open,
  onClose,
  targetType,
  targetId,
  targetName,
}: CorrectionModalProps) {
  const { language, submitCorrection } = useApp();
  const t = COPY[language];

  const [submissionType, setSubmissionType] = useState<SubmissionType>('incorrect_phone');
  const [suggestedValue, setSuggestedValue] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 8) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে অন্তত ৮ অক্ষরের সংক্ষিপ্ত বিবরণ লিখুন।'
          : 'Please enter a brief description (at least 8 characters).'
      );
      return;
    }
    submitCorrection({
      facility_id: targetType === 'facility' ? targetId : null,
      target_type: targetType,
      target_name: targetName,
      submission_type: submissionType,
      description: description.trim(),
      suggested_value: suggestedValue.trim(),
    });
    setSubmitted(true);
    setError(null);
  };

  const handleResetClose = () => {
    setSubmitted(false);
    setDescription('');
    setSuggestedValue('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="correction-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="correction-modal-title" className="text-lg font-semibold text-slate-900">
              {t.actions.report}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">{targetName}</p>
          </div>
          <button
            type="button"
            onClick={handleResetClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 space-y-4">
            <p className="text-sm text-[#0F9D75] font-medium">
              {language === 'bn'
                ? 'ধন্যবাদ! আপনার সংশোধনের প্রস্তাবটি অ্যাডমিন পর্যালোচনার জন্য জমা হয়েছে।'
                : 'Thank you. Your correction has been queued for administrator review.'}
            </p>
            <p className="text-xs text-slate-500">
              {language === 'bn'
                ? 'ব্যক্তিগত ড্যাশবোর্ডে আপনার জমা দেওয়া সংশোধনের অবস্থা দেখতে পারবেন।'
                : 'You can track the review status inside your Dashboard.'}
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleResetClose}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6]"
              >
                {language === 'bn' ? 'বন্ধ করুন' : 'Done'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {language === 'bn' ? 'সংশোধনের ধরন' : 'Issue type'}
              </label>
              <select
                value={submissionType}
                onChange={(e) => setSubmissionType(e.target.value as SubmissionType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B63CE]"
              >
                {SUBMISSION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {language === 'bn' ? 'প্রস্তাবিত সঠিক তথ্য (ঐচ্ছিক)' : 'Suggested value (optional)'}
              </label>
              <input
                type="text"
                value={suggestedValue}
                onChange={(e) => setSuggestedValue(e.target.value)}
                placeholder={
                  language === 'bn' ? 'সঠিক ফোন নম্বর, ঠিকানা বা সূত্র লিখুন' : 'Verified phone, address, or official source URL'
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B63CE]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {language === 'bn' ? 'বিবরণ' : 'Description'}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'কোন তথ্যটি ভুল এবং কোথা থেকে যাচাই করা যাবে তা লিখুন...'
                    : 'Explain what is outdated and how administrators can verify the update...'
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B63CE]"
              />
            </div>

            {error && <p className="text-xs text-[#C81E1E] font-medium">{error}</p>}

            <p className="text-xs text-slate-500">
              {language === 'bn'
                ? 'অনুগ্রহ করে কোনো ব্যক্তিগত চিকিৎসা রেকর্ড বা সংবেদনশীল তথ্য লিখবেন না।'
                : 'Please do not include personal medical records or private health information.'}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleResetClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6]"
              >
                {t.actions.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
