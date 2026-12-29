import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, FileUp, GitMerge, ShieldCheck, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { findPotentialDuplicates, parseCsv, validateFacilityImport } from '@/lib/importParser';
import { FACILITY_TYPE_LABELS, VERIFICATION_LABELS } from '@/i18n/translations';
import { formatDateBD } from '@/lib/utils';
import type { Facility, FacilityType, ImportReport, OwnershipType } from '@/types/database';

export default function AdminPage() {
  const {
    language,
    currentUser,
    isLiveSupabase,
    facilities,
    doctors,
    pharmacies,
    submissions,
    moderationLogs,
    upsertFacility,
    verifyFacility,
    toggleFacilityActive,
    mergeFacilities,
    bulkImportFacilities,
    reviewSubmission,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'facilities' | 'submissions' | 'duplicates' | 'import' | 'logs'>('overview');

  // Add Facility form
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameBn, setNewNameBn] = useState('');
  const [newType, setNewType] = useState<FacilityType>('government_hospital');
  const [newOwnership, setNewOwnership] = useState<OwnershipType>('Government');
  const [newDivision, setNewDivision] = useState('Dhaka');
  const [newDistrict, setNewDistrict] = useState('');
  const [newUpazila, setNewUpazila] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLat, setNewLat] = useState('');
  const [newLon, setNewLon] = useState('');
  const [newSource, setNewSource] = useState('DGHS Public Facility Registry');

  // CSV / JSON Import state
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const duplicates = useMemo(() => findPotentialDuplicates(facilities), [facilities]);
  const pendingSubs = submissions.filter((s) => s.status === 'pending');

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-[#0B63CE] mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">Administrator Access Required</h1>
        <p className="text-sm text-slate-600">
          In production, administrative routes and mutations are strictly protected by Supabase Row Level Security (`profiles.role = 'admin'`). Sign in with an authorized account to manage records.
        </p>
        <Link
          to="/auth"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#0B63CE] text-white text-sm font-semibold hover:bg-[#094FA6]"
        >
          Go to Sign in
        </Link>
      </div>
    );
  }

  const stats = {
    total: facilities.length,
    verified: facilities.filter((f) => f.verification_status === 'verified').length,
    unverified: facilities.filter((f) => f.verification_status !== 'verified').length,
    pendingSubs: pendingSubs.length,
    doctors: doctors.length,
    pharmacies: pharmacies.length,
  };

  const handleAddFacility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameEn.trim() || !newDistrict.trim()) return;
    const now = new Date().toISOString();
    const record: Facility = {
      id: `adm-${Date.now()}`,
      name_en: newNameEn.trim(),
      name_bn: newNameBn.trim() || null,
      facility_type: newType,
      ownership: newOwnership,
      division: newDivision,
      district: newDistrict.trim(),
      upazila: newUpazila.trim(),
      address: newAddress.trim(),
      latitude: newLat.trim() ? Number(newLat) : null,
      longitude: newLon.trim() ? Number(newLon) : null,
      phone: newPhone.trim() || null,
      email: null,
      website: null,
      source_name: newSource.trim() || 'Admin Entry',
      source_url: 'https://hris.mohfw.gov.bd/public/facility-registry/',
      verification_status: 'unverified',
      last_verified_at: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    upsertFacility(record, 'Added manually via Admin Console');
    setNewNameEn('');
    setNewNameBn('');
    setNewDistrict('');
    setNewUpazila('');
    setNewAddress('');
    setNewPhone('');
    setNewLat('');
    setNewLon('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    setImportReport(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setImportError('File exceeds 5 MB upload limit.');
      return;
    }
    try {
      const text = await file.text();
      let rows: Record<string, unknown>[] = [];
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        rows = Array.isArray(parsed) ? parsed : [];
      } else if (file.name.toLowerCase().endsWith('.csv')) {
        rows = parseCsv(text);
      } else {
        setImportError('Only .csv and .json dataset files are accepted.');
        return;
      }
      const report = validateFacilityImport(rows, facilities);
      setImportReport(report);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse import file.');
    }
  };

  const handleCommitImport = () => {
    if (!importReport || importReport.validRows.length === 0) return;
    bulkImportFacilities(
      importReport.validRows,
      `Validated import (${importReport.duplicates.length} duplicates skipped, ${importReport.invalidCoordinates.length} coordinate warnings)`
    );
    setImportSuccess(`Imported ${importReport.validRows.length} records as unverified entries pending review.`);
    setImportReport(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin & Moderation Console</h1>
          <p className="text-sm text-slate-600 mt-1">
            {isLiveSupabase
              ? 'Live mode — secured by Supabase Row Level Security.'
              : 'Preview moderation session — connect Supabase to enforce database-level RLS policies.'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'facilities', label: `Facilities (${facilities.length})` },
          { id: 'submissions', label: `Pending (${pendingSubs.length})` },
          { id: 'duplicates', label: `Duplicates (${duplicates.length})` },
          { id: 'import', label: 'CSV / JSON Import' },
          { id: 'logs', label: 'Audit Log' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
              tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { label: 'Total Facilities', value: stats.total },
            { label: 'Verified', value: stats.verified },
            { label: 'Unverified / Sample', value: stats.unverified },
            { label: 'Pending Reports', value: stats.pendingSubs },
            { label: 'Doctor Slots', value: stats.doctors },
            { label: 'Pharmacy Records', value: stats.pharmacies },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-2xl font-bold tabular-nums text-slate-900">{kpi.value}</p>
              <p className="text-xs text-slate-500 mt-1">{kpi.label}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'facilities' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddFacility}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">Add New Facility</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="English name *"
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Bangla name"
                value={newNameBn}
                onChange={(e) => setNewNameBn(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as FacilityType)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {(Object.keys(FACILITY_TYPE_LABELS) as FacilityType[]).map((k) => (
                  <option key={k} value={k}>
                    {FACILITY_TYPE_LABELS[k].en}
                  </option>
                ))}
              </select>
              <select
                value={newOwnership}
                onChange={(e) => setNewOwnership(e.target.value as OwnershipType)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="Government">Government</option>
                <option value="Private">Private</option>
                <option value="NGO">NGO</option>
                <option value="Autonomous">Autonomous</option>
              </select>
              <input
                type="text"
                placeholder="Division *"
                value={newDivision}
                onChange={(e) => setNewDivision(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                required
                placeholder="District *"
                value={newDistrict}
                onChange={(e) => setNewDistrict(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Upazila"
                value={newUpazila}
                onChange={(e) => setNewUpazila(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Address"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Verified phone"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Latitude (20.5 - 26.7)"
                value={newLat}
                onChange={(e) => setNewLat(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Longitude (88.0 - 92.8)"
                value={newLon}
                onChange={(e) => setNewLon(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Data source name"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold"
            >
              Add record (unverified)
            </button>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="p-3">Facility</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facilities.map((f) => (
                  <tr key={f.id} className={!f.is_active ? 'opacity-55' : ''}>
                    <td className="p-3">
                      <p className="font-semibold text-slate-900">{f.name_en}</p>
                      <p className="text-xs text-slate-500">
                        {FACILITY_TYPE_LABELS[f.facility_type].en} · {f.source_name}
                      </p>
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      {f.district}, {f.division}
                    </td>
                    <td className="p-3 text-xs">
                      <span
                        className={
                          f.verification_status === 'verified'
                            ? 'text-[#0F9D75] font-semibold'
                            : 'text-[#B45309] font-medium'
                        }
                      >
                        {VERIFICATION_LABELS[f.verification_status][language]}
                      </span>
                      {!f.is_active && <span className="block text-[#C81E1E]">Inactive</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        {f.verification_status !== 'verified' ? (
                          <button
                            type="button"
                            onClick={() =>
                              verifyFacility(f.id, 'verified', 'Verified by administrator review')
                            }
                            className="px-2.5 py-1 rounded text-xs font-medium bg-[#ECFDF5] text-[#0F9D75] hover:bg-emerald-100"
                          >
                            Verify
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              verifyFacility(f.id, 'unverified', 'Marked for re-verification')
                            }
                            className="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            Unverify
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            toggleFacilityActive(f.id, 'Updated operational status')
                          }
                          className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50"
                        >
                          {f.is_active ? 'Mark inactive' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'submissions' && (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {submissions.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No user submissions.</p>
          ) : (
            submissions.map((sub) => (
              <div key={sub.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {sub.target_type} · {sub.submission_type.replace('_', ' ')} ·{' '}
                    {formatDateBD(sub.created_at, language)}
                  </p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">{sub.target_name}</p>
                  <p className="text-sm text-slate-700 mt-1">{sub.description}</p>
                  {sub.suggested_value && (
                    <p className="text-xs text-[#0B63CE] mt-1">Suggested: {sub.suggested_value}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {sub.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, 'approved', 'Approved after verification')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F9D75] text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, 'rejected', 'Insufficient verification source')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-[#C81E1E] text-xs font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-semibold capitalize text-slate-600">
                      {sub.status}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'duplicates' && (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {duplicates.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No duplicate facilities detected (checked by normalized name + district and proximity within ~55m).
            </p>
          ) : (
            duplicates.map(([a, b, reason]) => (
              <div key={`${a.id}-${b.id}`} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm">
                  <p className="text-xs font-medium text-[#B45309] mb-1">{reason}</p>
                  <p className="font-semibold text-slate-900">{a.name_en} ({a.id})</p>
                  <p className="text-slate-600">Possible match: {b.name_en} ({b.id})</p>
                </div>
                <button
                  type="button"
                  onClick={() => mergeFacilities(a.id, b.id, reason)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B63CE] text-white text-xs font-semibold shrink-0"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>Keep first & merge</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'import' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Import Permitted CSV or JSON Dataset</h2>
            <p className="text-sm text-slate-600 mt-1">
              Validates required fields (`name_en`, `division`, `district`), Bangladesh coordinate bounds (`20.5–26.7°N`, `88.0–92.8°E`), and skips duplicates automatically.
            </p>
          </div>

          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-8 cursor-pointer hover:border-[#0B63CE] transition-colors">
            <FileUp className="w-6 h-6 text-[#0B63CE]" />
            <span className="text-sm font-medium text-slate-800">Choose CSV or JSON file (max 5 MB)</span>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          {importError && <p className="text-sm text-[#C81E1E] font-medium">{importError}</p>}
          {importSuccess && <p className="text-sm text-[#0F9D75] font-medium">{importSuccess}</p>}

          {importReport && (
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xl font-bold tabular-nums">{importReport.totalRows}</p>
                  <p className="text-xs text-slate-600">Total rows</p>
                </div>
                <div className="p-3 bg-[#ECFDF5] rounded-lg">
                  <p className="text-xl font-bold tabular-nums text-[#0F9D75]">{importReport.validRows.length}</p>
                  <p className="text-xs text-slate-600">Ready to import</p>
                </div>
                <div className="p-3 bg-[#FFFBEB] rounded-lg">
                  <p className="text-xl font-bold tabular-nums text-[#B45309]">{importReport.duplicates.length}</p>
                  <p className="text-xs text-slate-600">Duplicates skipped</p>
                </div>
                <div className="p-3 bg-[#FEF2F2] rounded-lg">
                  <p className="text-xl font-bold tabular-nums text-[#C81E1E]">
                    {importReport.invalidCoordinates.length + importReport.missingFields.length}
                  </p>
                  <p className="text-xs text-slate-600">Field/Coord issues</p>
                </div>
              </div>

              {importReport.validRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleCommitImport}
                  className="px-5 py-2.5 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-sm font-semibold"
                >
                  Import {importReport.validRows.length} validated record(s)
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'logs' && (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {moderationLogs.map((log) => (
            <div key={log.id} className="p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{log.action}</p>
                <span className="text-xs font-mono text-slate-500">
                  {formatDateBD(log.created_at, language)}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {log.admin_name} · {log.record_type} ({log.record_id}) — {log.reason}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
