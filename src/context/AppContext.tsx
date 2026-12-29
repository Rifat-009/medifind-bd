import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  OFFICIAL_EMERGENCY_CONTACTS,
  SEED_DOCTORS,
  SEED_FACILITIES,
  SEED_MODERATION_LOGS,
  SEED_PHARMACIES,
  SEED_SERVICES,
  SEED_SUBMISSIONS,
} from '@/data/seedData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  fetchDivisionHealthDataFromOsm,
  fetchNearbyHealthDataFromOsm,
} from '@/lib/overpassApi';
import { VERIFIED_BLOOD_BANKS } from '@/data/bloodBanks';
import { VERIFIED_DOCTORS } from '@/data/verifiedDoctors';
import {
  registerLocalAccount,
  resetLocalPassword,
  signInLocalAccount,
  updateLocalAccountProfile,
} from '@/lib/localAuth';
import { normalizeText } from '@/lib/utils';
import type {
  AppointmentReminder,
  BloodBank,
  BloodDonor,
  BloodGroup,
  Doctor,
  EmergencyContact,
  Facility,
  FacilityService,
  Language,
  ModerationLog,
  Pharmacy,
  Profile,
  SavedItem,
  SubmissionType,
  UserSubmission,
} from '@/types/database';

export interface UserLocation {
  lat: number;
  lon: number;
  accuracy?: number;
  source: 'gps' | 'manual';
  label?: string;
  updatedAt: string;
}

interface AppState {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;

  isLiveSupabase: boolean;
  isLoading: boolean;
  dataError: string | null;

  userLocation: UserLocation | null;
  isLocating: boolean;
  locationError: string | null;
  requestLocation: () => void;
  setManualLocation: (lat: number, lon: number, label: string) => void;
  clearLocation: () => void;

  isSyncingOsm: boolean;
  osmSyncMessage: string | null;
  osmSyncError: string | null;
  syncedDivisions: string[];
  syncDivisionFromOsm: (division: string, forceRefresh?: boolean) => Promise<void>;
  syncNearbyFromOsm: () => Promise<void>;

  currentUser: Profile | null;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    phone?: string
  ) => Promise<{ error?: string; needsEmailVerification?: boolean }>;
  signInPreview: (role: 'user' | 'admin', fullName?: string) => void;
  resetPassword: (email: string, newPassword?: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_language'>>) => Promise<void>;

  facilities: Facility[];
  services: FacilityService[];
  doctors: Doctor[];
  pharmacies: Pharmacy[];
  emergencyContacts: EmergencyContact[];
  bloodBanks: BloodBank[];
  bloodDonors: BloodDonor[];
  savedItems: SavedItem[];
  appointments: AppointmentReminder[];
  submissions: UserSubmission[];
  moderationLogs: ModerationLog[];

  registerBloodDonor: (input: {
    full_name: string;
    blood_group: BloodGroup;
    division: string;
    district: string;
    upazila: string;
    phone: string;
    last_donation_date: string | null;
    is_available: boolean;
    public_consent: boolean;
    notes: string;
  }) => Promise<{ error?: string }>;
  toggleDonorAvailability: (id: string) => void;
  deleteBloodDonor: (id: string) => void;

  toggleSavedItem: (itemType: 'facility' | 'doctor' | 'pharmacy', itemId: string) => void;
  isItemSaved: (itemType: 'facility' | 'doctor' | 'pharmacy', itemId: string) => boolean;

  addAppointment: (input: {
    facility_id: string | null;
    facility_name: string;
    title: string;
    appointment_date: string;
    appointment_time: string;
    notes: string;
  }) => void;
  toggleAppointmentComplete: (id: string) => void;
  deleteAppointment: (id: string) => void;

  submitCorrection: (input: {
    facility_id: string | null;
    target_type: 'facility' | 'doctor' | 'pharmacy' | 'diagnostic';
    target_name: string;
    submission_type: SubmissionType;
    description: string;
    suggested_value: string;
  }) => void;

  // Admin actions
  upsertFacility: (facility: Facility, reason?: string) => void;
  verifyFacility: (id: string, status: Facility['verification_status'], reason: string) => void;
  toggleFacilityActive: (id: string, reason: string) => void;
  mergeFacilities: (keepId: string, removeId: string, reason: string) => void;
  bulkImportFacilities: (items: Facility[], sourceNote: string) => void;
  upsertDoctor: (doctor: Doctor) => void;
  upsertPharmacy: (pharmacy: Pharmacy) => void;
  reviewSubmission: (id: string, status: 'approved' | 'rejected', reason: string) => void;
}

const STORAGE_KEY = 'medifind_bd_real_v2';
const LOCATION_STORAGE_KEY = 'medifind_bd_location_v1';

function loadSavedLocation(): UserLocation | null {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserLocation;
    if (
      typeof parsed?.lat === 'number' &&
      typeof parsed?.lon === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lon)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function mergeVerifiedDoctors(existing: Doctor[] | undefined): Doctor[] {
  const base = [...VERIFIED_DOCTORS];
  if (!existing || existing.length === 0) return base;
  const seen = new Set(base.map((d) => `${normalizeText(d.name)}|${normalizeText(d.district)}`));
  for (const doc of existing) {
    const key = `${normalizeText(doc.name)}|${normalizeText(doc.district)}`;
    if (!seen.has(key)) {
      seen.add(key);
      base.push(doc);
    }
  }
  return base;
}

interface PersistedSlice {
  language: Language;
  facilities: Facility[];
  doctors: Doctor[];
  pharmacies: Pharmacy[];
  savedItems: SavedItem[];
  appointments: AppointmentReminder[];
  submissions: UserSubmission[];
  moderationLogs: ModerationLog[];
  bloodDonors: BloodDonor[];
  previewProfile: Profile | null;
}

function loadLocalSlice(): Partial<PersistedSlice> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedSlice>;
  } catch {
    return {};
  }
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadLocalSlice(), []);

  const [language, setLanguageState] = useState<Language>(initial.language ?? 'en');
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [dataError, setDataError] = useState<string | null>(null);

  const [facilities, setFacilities] = useState<Facility[]>(initial.facilities ?? SEED_FACILITIES);
  const [services] = useState<FacilityService[]>(SEED_SERVICES);
  const [doctors, setDoctors] = useState<Doctor[]>(() => mergeVerifiedDoctors(initial.doctors));
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>(initial.pharmacies ?? SEED_PHARMACIES);
  const [emergencyContacts] = useState<EmergencyContact[]>(OFFICIAL_EMERGENCY_CONTACTS);
  const [bloodBanks] = useState<BloodBank[]>(VERIFIED_BLOOD_BANKS);
  const [bloodDonors, setBloodDonors] = useState<BloodDonor[]>(initial.bloodDonors ?? []);
  const [savedItems, setSavedItems] = useState<SavedItem[]>(initial.savedItems ?? []);
  const [appointments, setAppointments] = useState<AppointmentReminder[]>(initial.appointments ?? []);
  const [submissions, setSubmissions] = useState<UserSubmission[]>(initial.submissions ?? SEED_SUBMISSIONS);
  const [moderationLogs, setModerationLogs] = useState<ModerationLog[]>(
    initial.moderationLogs ?? SEED_MODERATION_LOGS
  );
  const [currentUser, setCurrentUser] = useState<Profile | null>(
    isSupabaseConfigured ? null : (initial.previewProfile ?? null)
  );

  const [userLocation, setUserLocation] = useState<UserLocation | null>(() => loadSavedLocation());
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [isSyncingOsm, setIsSyncingOsm] = useState(false);
  const [osmSyncMessage, setOsmSyncMessage] = useState<string | null>(null);
  const [osmSyncError, setOsmSyncError] = useState<string | null>(null);
  const [syncedDivisions, setSyncedDivisions] = useState<string[]>([]);

  // Sync HTML lang attribute for typography & accessibility
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Persist local state in browser when using demonstration mode (or preferences)
  useEffect(() => {
    try {
      const payload: PersistedSlice = {
        language,
        facilities,
        doctors,
        pharmacies,
        savedItems,
        appointments,
        submissions,
        moderationLogs,
        bloodDonors,
        previewProfile: isSupabaseConfigured ? null : currentUser,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [
    language,
    facilities,
    doctors,
    pharmacies,
    savedItems,
    appointments,
    submissions,
    moderationLogs,
    bloodDonors,
    currentUser,
  ]);

  // Load live data from Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let cancelled = false;

    async function hydrate() {
      setIsLoading(true);
      setDataError(null);
      try {
        const [{ data: facData, error: facErr }, { data: docData }, { data: phmData }, { data: donorData }, { data: sessionData }] =
          await Promise.all([
            supabase!.from('facilities').select('*').order('name_en'),
            supabase!.from('doctors').select('*').order('name'),
            supabase!.from('pharmacies').select('*').order('name'),
            supabase!.from('blood_donors').select('*').eq('public_consent', true).order('created_at', { ascending: false }),
            supabase!.auth.getSession(),
          ]);

        if (cancelled) return;
        if (facErr) {
          setDataError(facErr.message);
        } else if (facData && facData.length > 0) {
          setFacilities(facData as Facility[]);
        }
        if (docData && docData.length > 0) {
          setDoctors(mergeVerifiedDoctors(docData as Doctor[]));
        }
        if (phmData && phmData.length > 0) {
          setPharmacies(phmData as Pharmacy[]);
        }
        if (donorData && donorData.length > 0) {
          setBloodDonors(donorData as BloodDonor[]);
        }
        if (sessionData.session?.user) {
          const u = sessionData.session.user;
          const { data: prof } = await supabase!
            .from('profiles')
            .select('*')
            .eq('id', u.id)
            .maybeSingle();
          if (prof) {
            setCurrentUser(prof as Profile);
          } else {
            setCurrentUser({
              id: u.id,
              full_name: (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'User',
              email: u.email ?? '',
              phone: '',
              preferred_language: language,
              role: 'user',
              created_at: new Date().toISOString(),
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setDataError(err instanceof Error ? err.message : 'Unable to reach Supabase');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const persistLocation = useCallback((loc: UserLocation | null) => {
    try {
      if (loc) {
        localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
      } else {
        localStorage.removeItem(LOCATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors gracefully
    }
  }, []);

  const requestLocation = useCallback(() => {
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setLocationError(
        language === 'bn'
          ? 'নিরাপদ HTTPS সংযোগ ছাড়া GPS অবস্থান চালু করা যায় না। নিচে থেকে আপনার শহর বেছে নিন।'
          : 'GPS location requires a secure HTTPS connection. Please choose your city below.'
      );
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError(
        language === 'bn'
          ? 'এই ব্রাউজারে লোকেশন সেবা সমর্থিত নয়। নিচে থেকে আপনার শহর বেছে নিন।'
          : 'Geolocation is not supported in this browser. Please choose your city below.'
      );
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    const onSuccess = (pos: GeolocationPosition) => {
      const next: UserLocation = {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        source: 'gps',
        updatedAt: new Date().toISOString(),
      };
      setUserLocation(next);
      persistLocation(next);
      setIsLocating(false);
    };

    const handleFinalError = (err: GeolocationPositionError) => {
      if (err.code === err.PERMISSION_DENIED) {
        setLocationError(
          language === 'bn'
            ? 'অবস্থানের অনুমতি বন্ধ আছে। ব্রাউজারের অ্যাড্রেস বারের লক আইকন থেকে Location "Allow" করুন, অথবা নিচে থেকে শহর বেছে নিন।'
            : 'Location access is blocked. Allow Location in your browser site settings (lock icon), or pick your city below.'
        );
      } else if (err.code === err.TIMEOUT) {
        setLocationError(
          language === 'bn'
            ? 'GPS সিগন্যাল পেতে বেশি সময় লাগছে। আবার চেষ্টা করুন অথবা নিচে থেকে আপনার শহর বেছে নিন।'
            : 'Location lookup timed out. Please retry or pick your city manually below.'
        );
      } else {
        setLocationError(
          language === 'bn'
            ? 'এই মুহূর্তে আপনার অবস্থান নির্ণয় করা যায়নি। নিচে থেকে আপনার শহর বেছে নিন।'
            : 'Unable to determine your location right now. You can pick your city manually below.'
        );
      }
      setIsLocating(false);
    };

    // First attempt high-accuracy GPS; automatically fall back to network/approximate location.
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          handleFinalError(err);
          return;
        }
        navigator.geolocation.getCurrentPosition(onSuccess, handleFinalError, {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 300000,
        });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [language, persistLocation]);

  const setManualLocation = useCallback(
    (lat: number, lon: number, label: string) => {
      const next: UserLocation = {
        lat,
        lon,
        source: 'manual',
        label,
        updatedAt: new Date().toISOString(),
      };
      setUserLocation(next);
      persistLocation(next);
      setLocationError(null);
    },
    [persistLocation]
  );

  const clearLocation = useCallback(() => {
    setUserLocation(null);
    persistLocation(null);
    setLocationError(null);
  }, [persistLocation]);

  const mergeLiveOsmData = useCallback(
    (payload: { facilities: Facility[]; pharmacies: Pharmacy[]; doctors: Doctor[]; scopeLabel: string }) => {
      let addedFac = 0;
      let addedPhm = 0;
      let addedDoc = 0;

      setFacilities((prev) => {
        const seen = new Set(prev.map((f) => `${normalizeText(f.name_en)}|${normalizeText(f.district)}`));
        const fresh = payload.facilities.filter((f) => {
          const key = `${normalizeText(f.name_en)}|${normalizeText(f.district)}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        addedFac = fresh.length;
        return fresh.length > 0 ? [...prev, ...fresh] : prev;
      });

      setPharmacies((prev) => {
        const seen = new Set(prev.map((p) => `${normalizeText(p.name)}|${normalizeText(p.district)}`));
        const fresh = payload.pharmacies.filter((p) => {
          const key = `${normalizeText(p.name)}|${normalizeText(p.district)}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        addedPhm = fresh.length;
        return fresh.length > 0 ? [...prev, ...fresh] : prev;
      });

      setDoctors((prev) => {
        const seen = new Set(prev.map((d) => `${normalizeText(d.name)}|${normalizeText(d.district)}`));
        const fresh = payload.doctors.filter((d) => {
          const key = `${normalizeText(d.name)}|${normalizeText(d.district)}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        addedDoc = fresh.length;
        return fresh.length > 0 ? [...prev, ...fresh] : prev;
      });

      setOsmSyncMessage(
        `${payload.scopeLabel}: synced ${addedFac} facilities, ${addedPhm} pharmacies, ${addedDoc} doctor listings from OpenStreetMap.`
      );
    },
    []
  );

  const syncDivisionFromOsm = useCallback(
    async (division: string, forceRefresh = false) => {
      setIsSyncingOsm(true);
      setOsmSyncError(null);
      try {
        const payload = await fetchDivisionHealthDataFromOsm(division, forceRefresh);
        mergeLiveOsmData(payload);
        setSyncedDivisions((prev) => (prev.includes(division) ? prev : [...prev, division]));
      } catch (err) {
        setOsmSyncError(
          err instanceof Error
            ? err.message
            : 'OpenStreetMap Overpass API is temporarily busy. Verified directory records remain available.'
        );
      } finally {
        setIsSyncingOsm(false);
      }
    },
    [mergeLiveOsmData]
  );

  const syncNearbyFromOsm = useCallback(async () => {
    if (!userLocation) return;
    setIsSyncingOsm(true);
    setOsmSyncError(null);
    try {
      const payload = await fetchNearbyHealthDataFromOsm(userLocation.lat, userLocation.lon, 5000);
      mergeLiveOsmData(payload);
    } catch (err) {
      setOsmSyncError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch nearby OpenStreetMap records right now.'
      );
    } finally {
      setIsSyncingOsm(false);
    }
  }, [userLocation, mergeLiveOsmData]);

  // Automatically hydrate live Dhaka OpenStreetMap records once per 6-hour cache window
  useEffect(() => {
    let cancelled = false;
    fetchDivisionHealthDataFromOsm('Dhaka')
      .then((payload) => {
        if (!cancelled) {
          mergeLiveOsmData(payload);
          setSyncedDivisions((prev) => (prev.includes('Dhaka') ? prev : [...prev, 'Dhaka']));
        }
      })
      .catch(() => {
        // Silent graceful fallback — 35 verified real hospital records remain active
      });
    return () => {
      cancelled = true;
    };
  }, [mergeLiveOsmData]);

  const appendModerationLog = useCallback(
    (
      record_type: ModerationLog['record_type'],
      record_id: string,
      action: string,
      reason: string
    ) => {
      const entry: ModerationLog = {
        id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        admin_id: currentUser?.id ?? 'preview-admin',
        admin_name: currentUser?.full_name ?? 'Administrator',
        record_type,
        record_id,
        action,
        reason,
        created_at: new Date().toISOString(),
      };
      setModerationLogs((prev) => [entry, ...prev]);
    },
    [currentUser]
  );

  // Authentication (real Supabase Auth when configured; salted SHA-256 browser accounts otherwise)
  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error: error.message };
        if (data.user) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();
          setCurrentUser(
            (prof as Profile) ?? {
              id: data.user.id,
              full_name: email.split('@')[0],
              email,
              phone: '',
              preferred_language: language,
              role: 'user',
              created_at: new Date().toISOString(),
            }
          );
        }
        return {};
      }
      const res = await signInLocalAccount(email, password);
      if (res.error) return { error: res.error };
      if (res.profile) setCurrentUser(res.profile);
      return {};
    },
    [language]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      phone?: string
    ): Promise<{ error?: string; needsEmailVerification?: boolean }> => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, phone: phone ?? '' } },
        });
        if (error) return { error: error.message };
        return { needsEmailVerification: true };
      }
      const res = await registerLocalAccount({
        fullName,
        email,
        password,
        phone,
        language,
      });
      if (res.error) return { error: res.error };
      if (res.profile) setCurrentUser(res.profile);
      return { needsEmailVerification: false };
    },
    [language]
  );

  const signInPreview = useCallback(
    (role: 'user' | 'admin', fullName?: string) => {
      if (isSupabaseConfigured) return;
      setCurrentUser({
        id: role === 'admin' ? 'preview-admin-01' : 'preview-user-01',
        full_name: fullName?.trim() || (role === 'admin' ? 'Preview Moderator' : 'Preview Citizen'),
        email: role === 'admin' ? 'moderator@preview.local' : 'citizen@preview.local',
        phone: '',
        preferred_language: language,
        role,
        created_at: new Date().toISOString(),
      });
    },
    [language]
  );

  const resetPassword = useCallback(async (email: string, newPassword?: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) return { error: error.message };
      return { message: 'Password reset link sent. Please check your inbox.' };
    }
    if (!newPassword) {
      return { error: 'Please enter a new password (at least 6 characters).' };
    }
    return resetLocalPassword(email, newPassword);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_language'>>) => {
      if (!currentUser) return;
      const next = { ...currentUser, ...updates };
      setCurrentUser(next);
      if (updates.preferred_language) setLanguageState(updates.preferred_language);
      if (isSupabaseConfigured && supabase) {
        await supabase.from('profiles').update(updates).eq('id', currentUser.id);
      } else {
        updateLocalAccountProfile(currentUser.id, updates);
      }
    },
    [currentUser]
  );

  // Saved items
  const isItemSaved = useCallback(
    (itemType: 'facility' | 'doctor' | 'pharmacy', itemId: string) =>
      savedItems.some((s) => s.item_type === itemType && s.item_id === itemId),
    [savedItems]
  );

  const toggleSavedItem = useCallback(
    (itemType: 'facility' | 'doctor' | 'pharmacy', itemId: string) => {
      const uid = currentUser?.id ?? 'guest-local';
      setSavedItems((prev) => {
        const exists = prev.find((s) => s.item_type === itemType && s.item_id === itemId);
        if (exists) {
          return prev.filter((s) => !(s.item_type === itemType && s.item_id === itemId));
        }
        return [
          {
            id: `sav-${Date.now()}`,
            user_id: uid,
            item_type: itemType,
            item_id: itemId,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [currentUser]
  );

  // Appointment reminders (explicitly personal reminders, never provider bookings)
  const addAppointment = useCallback(
    (input: {
      facility_id: string | null;
      facility_name: string;
      title: string;
      appointment_date: string;
      appointment_time: string;
      notes: string;
    }) => {
      const next: AppointmentReminder = {
        id: `apt-${Date.now()}`,
        user_id: currentUser?.id ?? 'guest-local',
        ...input,
        status: 'upcoming',
        created_at: new Date().toISOString(),
      };
      setAppointments((prev) => [next, ...prev]);
    },
    [currentUser]
  );

  const toggleAppointmentComplete = useCallback((id: string) => {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: a.status === 'completed' ? 'upcoming' : 'completed' } : a
      )
    );
  }, []);

  const deleteAppointment = useCallback((id: string) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  // User submissions
  const submitCorrection = useCallback(
    (input: {
      facility_id: string | null;
      target_type: 'facility' | 'doctor' | 'pharmacy' | 'diagnostic';
      target_name: string;
      submission_type: SubmissionType;
      description: string;
      suggested_value: string;
    }) => {
      const entry: UserSubmission = {
        id: `sub-${Date.now()}`,
        user_id: currentUser?.id ?? 'guest-local',
        ...input,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      setSubmissions((prev) => [entry, ...prev]);
    },
    [currentUser]
  );

  // Admin actions
  const upsertFacility = useCallback(
    (facility: Facility, reason = 'Added or updated record') => {
      setFacilities((prev) => {
        const exists = prev.some((f) => f.id === facility.id);
        if (exists) {
          return prev.map((f) => (f.id === facility.id ? { ...facility, updated_at: new Date().toISOString() } : f));
        }
        return [facility, ...prev];
      });
      appendModerationLog('facility', facility.id, `Saved facility: ${facility.name_en}`, reason);
    },
    [appendModerationLog]
  );

  const verifyFacility = useCallback(
    (id: string, status: Facility['verification_status'], reason: string) => {
      const now = new Date().toISOString().split('T')[0];
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === id
            ? {
                ...f,
                verification_status: status,
                last_verified_at: status === 'verified' ? now : f.last_verified_at,
                updated_at: new Date().toISOString(),
              }
            : f
        )
      );
      appendModerationLog('facility', id, `Verification set to ${status}`, reason);
    },
    [appendModerationLog]
  );

  const toggleFacilityActive = useCallback(
    (id: string, reason: string) => {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, is_active: !f.is_active, updated_at: new Date().toISOString() } : f
        )
      );
      appendModerationLog('facility', id, 'Toggled active status', reason);
    },
    [appendModerationLog]
  );

  const mergeFacilities = useCallback(
    (keepId: string, removeId: string, reason: string) => {
      setFacilities((prev) => prev.filter((f) => f.id !== removeId));
      appendModerationLog('facility', keepId, `Merged duplicate ${removeId} into ${keepId}`, reason);
    },
    [appendModerationLog]
  );

  const bulkImportFacilities = useCallback(
    (items: Facility[], sourceNote: string) => {
      setFacilities((prev) => [...items, ...prev]);
      appendModerationLog(
        'import',
        `batch-${Date.now()}`,
        `Imported ${items.length} facilities`,
        sourceNote
      );
    },
    [appendModerationLog]
  );

  const upsertDoctor = useCallback(
    (doctor: Doctor) => {
      setDoctors((prev) => {
        const exists = prev.some((d) => d.id === doctor.id);
        return exists ? prev.map((d) => (d.id === doctor.id ? doctor : d)) : [doctor, ...prev];
      });
      appendModerationLog('doctor', doctor.id, `Updated doctor record: ${doctor.name}`, 'Admin action');
    },
    [appendModerationLog]
  );

  const upsertPharmacy = useCallback(
    (pharmacy: Pharmacy) => {
      setPharmacies((prev) => {
        const exists = prev.some((p) => p.id === pharmacy.id);
        return exists ? prev.map((p) => (p.id === pharmacy.id ? pharmacy : p)) : [pharmacy, ...prev];
      });
      appendModerationLog('pharmacy', pharmacy.id, `Updated pharmacy record: ${pharmacy.name}`, 'Admin action');
    },
    [appendModerationLog]
  );

  const registerBloodDonor = useCallback(
    async (input: {
      full_name: string;
      blood_group: BloodGroup;
      division: string;
      district: string;
      upazila: string;
      phone: string;
      last_donation_date: string | null;
      is_available: boolean;
      public_consent: boolean;
      notes: string;
    }): Promise<{ error?: string }> => {
      if (!input.public_consent) {
        return { error: 'Explicit consent is required before displaying donor contact information.' };
      }
      const record: BloodDonor = {
        id: `donor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        user_id: currentUser?.id ?? null,
        full_name: input.full_name.trim(),
        blood_group: input.blood_group,
        division: input.division,
        district: input.district.trim(),
        upazila: input.upazila.trim(),
        phone: input.phone.trim(),
        last_donation_date: input.last_donation_date || null,
        is_available: input.is_available,
        public_consent: true,
        notes: input.notes.trim(),
        created_at: new Date().toISOString(),
      };

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('blood_donors')
          .insert({
            user_id: currentUser?.id ?? null,
            full_name: record.full_name,
            blood_group: record.blood_group,
            division: record.division,
            district: record.district,
            upazila: record.upazila,
            phone: record.phone,
            last_donation_date: record.last_donation_date,
            is_available: record.is_available,
            public_consent: true,
            notes: record.notes,
          })
          .select()
          .single();
        if (error) return { error: error.message };
        if (data) {
          setBloodDonors((prev) => [data as BloodDonor, ...prev]);
          return {};
        }
      }

      setBloodDonors((prev) => [record, ...prev]);
      return {};
    },
    [currentUser]
  );

  const toggleDonorAvailability = useCallback((id: string) => {
    setBloodDonors((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const nextAvail = !d.is_available;
        if (isSupabaseConfigured && supabase) {
          supabase.from('blood_donors').update({ is_available: nextAvail }).eq('id', id);
        }
        return { ...d, is_available: nextAvail };
      })
    );
  }, []);

  const deleteBloodDonor = useCallback((id: string) => {
    setBloodDonors((prev) => prev.filter((d) => d.id !== id));
    if (isSupabaseConfigured && supabase) {
      supabase.from('blood_donors').delete().eq('id', id);
    }
  }, []);

  const reviewSubmission = useCallback(
    (id: string, status: 'approved' | 'rejected', reason: string) => {
      setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      appendModerationLog('submission', id, `Marked submission ${status}`, reason);
    },
    [appendModerationLog]
  );

  const value: AppState = {
    language,
    setLanguage,
    toggleLanguage,
    isLiveSupabase: isSupabaseConfigured,
    isLoading,
    dataError,
    userLocation,
    isLocating,
    locationError,
    requestLocation,
    setManualLocation,
    clearLocation,
    isSyncingOsm,
    osmSyncMessage,
    osmSyncError,
    syncedDivisions,
    syncDivisionFromOsm,
    syncNearbyFromOsm,
    currentUser,
    signIn,
    signUp,
    signInPreview,
    resetPassword,
    signOut,
    updateProfile,
    facilities,
    services,
    doctors,
    pharmacies,
    emergencyContacts,
    bloodBanks,
    bloodDonors,
    savedItems,
    appointments,
    submissions,
    moderationLogs,
    registerBloodDonor,
    toggleDonorAvailability,
    deleteBloodDonor,
    toggleSavedItem,
    isItemSaved,
    addAppointment,
    toggleAppointmentComplete,
    deleteAppointment,
    submitCorrection,
    upsertFacility,
    verifyFacility,
    toggleFacilityActive,
    mergeFacilities,
    bulkImportFacilities,
    upsertDoctor,
    upsertPharmacy,
    reviewSubmission,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
