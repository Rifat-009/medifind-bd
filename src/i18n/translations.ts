import type { FacilityType, Language, VerificationStatus } from '@/types/database';

export const FACILITY_TYPE_LABELS: Record<FacilityType, { en: string; bn: string }> = {
  government_hospital: { en: 'Government Hospital', bn: 'সরকারি হাসপাতাল' },
  private_hospital: { en: 'Private Hospital', bn: 'বেসরকারি হাসপাতাল' },
  medical_college: { en: 'Medical College Hospital', bn: 'মেডিকেল কলেজ হাসপাতাল' },
  clinic: { en: 'Clinic', bn: 'ক্লিনিক' },
  community_clinic: { en: 'Community Clinic', bn: 'কমিউনিটি ক্লিনিক' },
  diagnostic_centre: { en: 'Diagnostic Centre', bn: 'ডায়াগনস্টিক সেন্টার' },
  specialized: { en: 'Specialized Institute', bn: 'বিশেষায়িত প্রতিষ্ঠান' },
  pharmacy: { en: 'Pharmacy', bn: 'ফার্মেসি' },
  other: { en: 'Other Registered Facility', bn: 'অন্যান্য নিবন্ধিত কেন্দ্র' },
};

export const VERIFICATION_LABELS: Record<VerificationStatus, { en: string; bn: string }> = {
  verified: { en: 'Verified record', bn: 'যাচাইকৃত তথ্য' },
  unverified: { en: 'Unverified', bn: 'অযাচাইকৃত' },
  community_submitted: { en: 'OpenStreetMap live', bn: 'OpenStreetMap তথ্য' },
  demo_sample: { en: 'Demonstration sample', bn: 'নমুনা তথ্য' },
};

export const BANGLADESH_DIVISIONS = [
  { id: 'Dhaka', en: 'Dhaka', bn: 'ঢাকা', lat: 23.8103, lon: 90.4125 },
  { id: 'Chattogram', en: 'Chattogram', bn: 'চট্টগ্রাম', lat: 22.3569, lon: 91.7832 },
  { id: 'Rajshahi', en: 'Rajshahi', bn: 'রাজশাহী', lat: 24.3745, lon: 88.6042 },
  { id: 'Khulna', en: 'Khulna', bn: 'খুলনা', lat: 22.8456, lon: 89.5403 },
  { id: 'Barishal', en: 'Barishal', bn: 'বরিশাল', lat: 22.701, lon: 90.3535 },
  { id: 'Sylhet', en: 'Sylhet', bn: 'সিলেট', lat: 24.8949, lon: 91.8687 },
  { id: 'Rangpur', en: 'Rangpur', bn: 'রংপুর', lat: 25.7439, lon: 89.2752 },
  { id: 'Mymensingh', en: 'Mymensingh', bn: 'ময়মনসিংহ', lat: 24.7471, lon: 90.4203 },
] as const;

export const OWNERSHIP_LABELS: Record<string, { en: string; bn: string }> = {
  Government: { en: 'Government', bn: 'সরকারি' },
  Private: { en: 'Private', bn: 'বেসরকারি' },
  NGO: { en: 'NGO', bn: 'এনজিও' },
  Autonomous: { en: 'Autonomous', bn: 'স্বায়ত্তশাসিত' },
};

export const COPY = {
  en: {
    brand: 'MediFind BD',
    tagline: 'Find Healthcare. Find Help. Stay Informed.',
    nav: {
      home: 'Home',
      hospitals: 'Hospitals',
      doctors: 'Doctors',
      pharmacies: 'Pharmacies',
      bloodBank: 'Blood Bank',
      emergency: 'Emergency',
      map: 'Map',
      diagnostics: 'Diagnostics',
      analytics: 'Analytics',
      about: 'About',
      dashboard: 'Dashboard',
      admin: 'Admin',
      signIn: 'Sign in',
    },
    hero: {
      heading: 'Find Healthcare Near You',
      description: 'Discover hospitals, clinics, pharmacies and healthcare services across Bangladesh.',
      searchPlaceholder: 'Search hospital, clinic, district, or Bangla name...',
      allDivisions: 'All Divisions',
      searchBtn: 'Search',
      useLocation: 'Use My Location',
      locating: 'Locating...',
      locationActive: 'Location active (straight-line distance)',
      locationError: 'Location permission denied or unavailable.',
    },
    disclaimer:
      'MediFind BD provides healthcare facility information for discovery purposes. It does not replace professional medical advice, diagnosis, or emergency services.',
    sections: {
      categories: 'Healthcare Categories',
      nearby: 'Nearby Healthcare Facilities',
      divisions: 'Browse by Division',
      recent: 'Recently Updated Records',
      emergencyTitle: 'Need Immediate Emergency Help?',
      emergencyDesc:
        'Call Bangladesh National Emergency Service (999) for urgent medical, police, or fire emergencies. MediFind BD is a directory, not an emergency dispatch service.',
      call999: 'Call 999 Now',
      viewEmergency: 'Emergency Directory',
      howItWorks: 'How MediFind BD Works',
      viewAll: 'View all',
    },
    steps: [
      {
        num: '01.',
        title: 'Search by place or type',
        desc: 'Filter facilities by division, district, upazila, ownership, or Bangla and English names.',
      },
      {
        num: '02.',
        title: 'Check source & verification',
        desc: 'Every listing shows its public data source, verification status, and last review date.',
      },
      {
        num: '03.',
        title: 'Locate and connect directly',
        desc: 'Inspect coordinates on OpenStreetMap, open external directions, or dial official phone lines.',
      },
      {
        num: '04.',
        title: 'Report outdated details',
        desc: 'Help keep public information accurate by submitting corrections for administrator review.',
      },
    ],
    actions: {
      details: 'View details',
      directions: 'Directions (OSM)',
      googleDirections: 'Google Maps',
      save: 'Save',
      saved: 'Saved',
      report: 'Suggest correction',
      call: 'Call',
      clearFilters: 'Clear filters',
      previous: 'Previous',
      next: 'Next',
      cancel: 'Cancel',
      submit: 'Submit',
    },
    dataMode: {
      demoTitle: 'Real Public Directory + Live OpenStreetMap API',
      demoDesc:
        'Showing verified Bangladesh hospitals, official hotlines, and live OpenStreetMap Overpass API records (free, no API key required). Connect Supabase anytime for shared multi-user persistence.',
      liveTitle: 'Connected to Supabase',
      liveDesc: 'Reading live records with Row Level Security.',
    },
  },
  bn: {
    brand: 'MediFind BD',
    tagline: 'স্বাস্থ্যসেবা খুঁজুন। সহায়তা পান। সচেতন থাকুন।',
    nav: {
      home: 'হোম',
      hospitals: 'হাসপাতাল',
      doctors: 'ডাক্তার',
      pharmacies: 'ফার্মেসি',
      bloodBank: 'ব্লাড ব্যাংক',
      emergency: 'জরুরি',
      map: 'ম্যাপ',
      diagnostics: 'ডায়াগনস্টিক',
      analytics: 'পরিসংখ্যান',
      about: 'সম্পর্কে',
      dashboard: 'ড্যাশবোর্ড',
      admin: 'অ্যাডমিন',
      signIn: 'সাইন ইন',
    },
    hero: {
      heading: 'আপনার কাছের স্বাস্থ্যসেবা খুঁজুন',
      description: 'সারা বাংলাদেশের হাসপাতাল, ক্লিনিক, ফার্মেসি এবং স্বাস্থ্যসেবা কেন্দ্র সহজেই খুঁজে পান।',
      searchPlaceholder: 'হাসপাতাল, ক্লিনিক, জেলা বা বাংলা নামে খুঁজুন...',
      allDivisions: 'সকল বিভাগ',
      searchBtn: 'খুঁজুন',
      useLocation: 'আমার অবস্থান ব্যবহার করুন',
      locating: 'অবস্থান নির্ণয় হচ্ছে...',
      locationActive: 'অবস্থান সক্রিয় (সরলরৈখিক দূরত্ব)',
      locationError: 'অবস্থানের অনুমতি পাওয়া যায়নি বা উপলব্ধ নয়।',
    },
    disclaimer:
      'MediFind BD কেবল স্বাস্থ্যসেবা কেন্দ্র খুঁজে পাওয়ার তথ্য প্রদান করে। এটি পেশাদার চিকিৎসা পরামর্শ, রোগ নির্ণয় বা জরুরি সেবার বিকল্প নয়।',
    sections: {
      categories: 'স্বাস্থ্যসেবার বিভাগসমূহ',
      nearby: 'কাছাকাছি স্বাস্থ্যসেবা কেন্দ্র',
      divisions: 'বিভাগ অনুযায়ী ব্রাউজ করুন',
      recent: 'সাম্প্রতিক হালনাগাদ তথ্য',
      emergencyTitle: 'তাৎক্ষণিক জরুরি সহায়তা প্রয়োজন?',
      emergencyDesc:
        'জরুরি চিকিৎসা, পুলিশ বা ফায়ার সার্ভিসের জন্য জাতীয় জরুরি সেবা ৯৯৯-এ কল করুন। MediFind BD একটি তথ্য ডিরেক্টরি, এটি সরাসরি জরুরি রেসপন্স সেবা নয়।',
      call999: 'এখনই ৯৯৯-এ কল করুন',
      viewEmergency: 'জরুরি তথ্য কেন্দ্র',
      howItWorks: 'MediFind BD যেভাবে কাজ করে',
      viewAll: 'সব দেখুন',
    },
    steps: [
      {
        num: '01.',
        title: 'এলাকা বা ধরন অনুযায়ী খুঁজুন',
        desc: 'বিভাগ, জেলা, উপজেলা, সরকারি/বেসরকারি বা বাংলা ও ইংরেজি নামে কেন্দ্র খুঁজুন।',
      },
      {
        num: '02.',
        title: 'উৎস ও যাচাইয়ের অবস্থা দেখুন',
        desc: 'প্রতিটি তথ্যে সরকারি/উন্মুক্ত উৎস, যাচাইয়ের অবস্থা এবং সর্বশেষ পর্যালোচনার তারিখ থাকে।',
      },
      {
        num: '03.',
        title: 'ম্যাপে অবস্থান ও যোগাযোগ দেখুন',
        desc: 'OpenStreetMap-এ অবস্থান দেখুন, বাহ্যিক দিকনির্দেশনা খুলুন বা যাচাইকৃত নম্বরে কল করুন।',
      },
      {
        num: '04.',
        title: 'পুরোনো তথ্য সংশোধনের প্রস্তাব দিন',
        desc: 'অ্যাডমিন পর্যালোচনার জন্য সংশোধনী পাঠিয়ে জনস্বার্থে তথ্য নির্ভুল রাখতে সহায়তা করুন।',
      },
    ],
    actions: {
      details: 'বিস্তারিত দেখুন',
      directions: 'দিকনির্দেশনা (OSM)',
      googleDirections: 'গুগল ম্যাপ',
      save: 'সংরক্ষণ',
      saved: 'সংরক্ষিত',
      report: 'সংশোধনের প্রস্তাব',
      call: 'কল করুন',
      clearFilters: 'ফিল্টার মুছুন',
      previous: 'আগে',
      next: 'পরে',
      cancel: 'বাতিল',
      submit: 'জমা দিন',
    },
    dataMode: {
      demoTitle: 'বাস্তব সরকারি ডিরেক্টরি + লাইভ OpenStreetMap API',
      demoDesc:
        'বাংলাদেশের যাচাইকৃত সরকারি/বেসরকারি হাসপাতাল, অফিসিয়াল হেল্পলাইন এবং ফ্রি OpenStreetMap Overpass API থেকে সরাসরি সংগৃহীত তথ্য দেখানো হচ্ছে।',
      liveTitle: 'Supabase-এর সাথে সংযুক্ত',
      liveDesc: 'Row Level Security সহ সরাসরি ডেটা লোড হচ্ছে।',
    },
  },
} as const;

export function getDivisionLabel(division: string, lang: Language): string {
  const match = BANGLADESH_DIVISIONS.find(
    (d) => d.id.toLowerCase() === division.toLowerCase()
  );
  return match ? match[lang] : division;
}
