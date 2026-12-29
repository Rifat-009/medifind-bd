import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { BANGLADESH_DIVISIONS } from '@/i18n/translations';

interface OsmSyncBarProps {
  defaultDivision?: string;
}

export function OsmSyncBar({ defaultDivision = 'Dhaka' }: OsmSyncBarProps) {
  const {
    language,
    isSyncingOsm,
    osmSyncMessage,
    osmSyncError,
    userLocation,
    syncDivisionFromOsm,
    syncNearbyFromOsm,
  } = useApp();

  const [selectedDiv, setSelectedDiv] = useState(defaultDivision);

  return (
    <div className="bg-[#EEF5FC] border border-blue-200/80 rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="text-xs text-slate-700 leading-relaxed">
        <span className="font-semibold text-slate-900">
          {language === 'bn'
            ? 'লাইভ OpenStreetMap API (ফ্রি, কী ছাড়া): '
            : 'Live OpenStreetMap Overpass API (free, no key): '}
        </span>
        {osmSyncMessage ? (
          <span>{osmSyncMessage}</span>
        ) : (
          <span>
            {language === 'bn'
              ? 'যেকোনো বিভাগের বাস্তব হাসপাতাল, ক্লিনিক, ডায়াগনস্টিক ও ফার্মেসি সরাসরি আনুন।'
              : 'Pull real mapped hospitals, clinics, diagnostic labs, pharmacies, and doctor offices for any division.'}
          </span>
        )}
        {osmSyncError && (
          <span className="block text-[#B45309] font-medium mt-0.5">{osmSyncError}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <select
          value={selectedDiv}
          onChange={(e) => setSelectedDiv(e.target.value)}
          aria-label="Select division for live OpenStreetMap sync"
          className="h-9 px-2.5 rounded-lg border border-blue-200 bg-white text-xs font-medium text-slate-800"
        >
          {BANGLADESH_DIVISIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d[language]}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={isSyncingOsm}
          onClick={() => syncDivisionFromOsm(selectedDiv, false)}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#0B63CE] hover:bg-[#094FA6] text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOsm ? 'animate-spin' : ''}`} />
          <span>
            {isSyncingOsm
              ? language === 'bn'
                ? 'লোড হচ্ছে...'
                : 'Syncing...'
              : language === 'bn'
              ? 'লাইভ ডেটা আনুন'
              : 'Load live data'}
          </span>
        </button>

        {userLocation && (
          <button
            type="button"
            disabled={isSyncingOsm}
            onClick={syncNearbyFromOsm}
            className="h-9 px-3 rounded-lg border border-[#0B63CE] bg-white hover:bg-blue-50 text-[#0B63CE] text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {language === 'bn' ? 'আমার ৫ কিমি' : 'Sync 5 km nearby'}
          </button>
        )}
      </div>
    </div>
  );
}
