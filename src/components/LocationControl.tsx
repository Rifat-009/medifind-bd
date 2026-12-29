import { useState } from 'react';
import { LocateFixed, Loader2, MapPin, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { BANGLADESH_DIVISIONS } from '@/i18n/translations';

interface LocationControlProps {
  compact?: boolean;
  onLocationChange?: () => void;
}

export function LocationControl({ compact = false, onLocationChange }: LocationControlProps) {
  const {
    language,
    userLocation,
    isLocating,
    locationError,
    requestLocation,
    setManualLocation,
    clearLocation,
  } = useApp();

  const [showManual, setShowManual] = useState(false);

  const handleUseGps = () => {
    requestLocation();
    onLocationChange?.();
  };

  const handlePickDivision = (divId: string) => {
    const div = BANGLADESH_DIVISIONS.find((d) => d.id === divId);
    if (!div) return;
    setManualLocation(div.lat, div.lon, div[language]);
    setShowManual(false);
    onLocationChange?.();
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleUseGps}
          disabled={isLocating}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-[#0B63CE] bg-[#EEF5FC] hover:bg-blue-100/80 transition-colors min-h-[40px] disabled:opacity-60 whitespace-nowrap"
        >
          {isLocating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LocateFixed className="w-4 h-4" />
          )}
          <span>
            {isLocating
              ? language === 'bn'
                ? 'অবস্থান নির্ণয় হচ্ছে...'
                : 'Locating...'
              : userLocation
              ? language === 'bn'
                ? userLocation.source === 'gps'
                  ? `জিপিএস সক্রিয়${userLocation.accuracy ? ` (±${Math.round(userLocation.accuracy)} মি)` : ''}`
                  : `শহর: ${userLocation.label ?? ''}`
                : userLocation.source === 'gps'
                ? `GPS active${userLocation.accuracy ? ` (±${Math.round(userLocation.accuracy)}m)` : ''}`
                : `Area: ${userLocation.label ?? 'Custom'}`
              : language === 'bn'
              ? 'আমার অবস্থান ব্যবহার করুন'
              : 'Use My Location'}
          </span>
        </button>

        {userLocation ? (
          <button
            type="button"
            onClick={clearLocation}
            aria-label={language === 'bn' ? 'অবস্থান মুছুন' : 'Clear location'}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 min-h-[40px]"
          >
            <X className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'মুছুন' : 'Clear'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowManual((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 min-h-[40px] whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            <span>
              {language === 'bn' ? 'শহর বেছে নিন' : 'Choose city'}
            </span>
          </button>
        )}
      </div>

      {userLocation && (
        <p className="text-xs text-slate-500 font-mono tabular-nums">
          {userLocation.lat.toFixed(4)}, {userLocation.lon.toFixed(4)}
          {' · '}
          <span className="font-sans">
            {language === 'bn'
              ? 'সরলরৈখিক দূরত্ব অনুযায়ী সাজানো হচ্ছে'
              : 'Sorting by straight-line distance'}
          </span>
        </p>
      )}

      {locationError && (
        <div className="text-xs text-[#92400E] bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2">
          <p className="font-medium">{locationError}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-amber-800 mr-1">
              {language === 'bn' ? 'ম্যানুয়ালি শহর নির্বাচন করুন:' : 'Set area manually:'}
            </span>
            {BANGLADESH_DIVISIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => handlePickDivision(d.id)}
                className="px-2 py-1 rounded bg-white border border-amber-300 text-slate-800 hover:bg-amber-100 font-medium transition-colors"
              >
                {d[language]}
              </button>
            ))}
          </div>
        </div>
      )}

      {!locationError && showManual && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
          <p className="text-xs text-slate-600">
            {language === 'bn'
              ? 'যেকোনো বিভাগীয় শহর নির্বাচন করে দূরত্ব অনুযায়ী কাছের কেন্দ্র দেখুন:'
              : 'Pick your nearest division centre for straight-line distance sorting:'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {BANGLADESH_DIVISIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => handlePickDivision(d.id)}
                className="px-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-800 hover:border-[#0B63CE] hover:text-[#0B63CE] transition-colors"
              >
                {d[language]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
