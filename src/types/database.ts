export type Language = 'en' | 'bn';

export type VerificationStatus = 'verified' | 'unverified' | 'community_submitted' | 'demo_sample';

export type OwnershipType = 'Government' | 'Private' | 'NGO' | 'Autonomous';

export type FacilityType =
  | 'government_hospital'
  | 'private_hospital'
  | 'medical_college'
  | 'clinic'
  | 'community_clinic'
  | 'diagnostic_centre'
  | 'specialized'
  | 'pharmacy'
  | 'other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  preferred_language: Language;
  role: 'user' | 'admin';
  created_at: string;
}

export interface Facility {
  id: string;
  name_en: string;
  name_bn: string | null;
  facility_type: FacilityType;
  ownership: OwnershipType;
  division: string;
  district: string;
  upazila: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  source_name: string;
  source_url: string;
  verification_status: VerificationStatus;
  last_verified_at: string | null;
  is_active: boolean;
  is_demo_record?: boolean;
  created_at: string;
  updated_at: string;
}

export interface FacilityService {
  id: string;
  facility_id: string;
  service_name: string;
  confirmed_price_bdt: number | null;
  verification_status: VerificationStatus;
  source_url: string;
  last_verified_at: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  qualifications: string | null;
  facility_id: string | null;
  affiliated_facility_name: string;
  division: string;
  district: string;
  chamber_address: string | null;
  phone: string | null;
  designation?: string | null;
  visiting_hours?: string | null;
  diseases?: string[];
  source_name: string;
  source_url: string;
  verification_status: VerificationStatus;
  last_verified_at: string | null;
  is_demo_record?: boolean;
}

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  division: string;
  district: string;
  upazila: string;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  source_name: string;
  source_url: string;
  verification_status: VerificationStatus;
  last_verified_at: string | null;
  is_demo_record?: boolean;
}

export interface EmergencyContact {
  id: string;
  title_en: string;
  title_bn: string;
  number: string;
  category: 'national' | 'health' | 'ambulance' | 'fire' | 'support';
  authority_type: 'official' | 'community_submitted';
  coverage_en: string;
  coverage_bn: string;
  source_name: string;
  source_url: string;
  last_verified_at: string;
}

export interface SavedItem {
  id: string;
  user_id: string;
  item_type: 'facility' | 'doctor' | 'pharmacy';
  item_id: string;
  created_at: string;
}

export interface AppointmentReminder {
  id: string;
  user_id: string;
  facility_id: string | null;
  facility_name: string;
  title: string;
  appointment_date: string;
  appointment_time: string;
  notes: string;
  status: 'upcoming' | 'completed';
  created_at: string;
}

export type SubmissionType =
  | 'incorrect_phone'
  | 'incorrect_address'
  | 'incorrect_location'
  | 'outdated_service'
  | 'closed_facility'
  | 'new_facility'
  | 'other';

export interface UserSubmission {
  id: string;
  user_id: string;
  facility_id: string | null;
  target_type: 'facility' | 'doctor' | 'pharmacy' | 'diagnostic';
  target_name: string;
  submission_type: SubmissionType;
  description: string;
  suggested_value: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface ModerationLog {
  id: string;
  admin_id: string;
  admin_name: string;
  record_type: 'facility' | 'doctor' | 'pharmacy' | 'submission' | 'import';
  record_id: string;
  action: string;
  reason: string;
  created_at: string;
}

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface BloodBank {
  id: string;
  name_en: string;
  name_bn: string;
  organization_type: 'hospital_department' | 'red_crescent' | 'voluntary_network' | 'foundation' | 'police';
  division: string;
  district: string;
  address: string;
  hotlines: string[];
  email: string | null;
  website: string | null;
  source_name: string;
  source_url: string;
  last_verified_at: string;
}

export interface BloodDonor {
  id: string;
  user_id: string | null;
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
  created_at: string;
}

export interface ImportReport {
  totalRows: number;
  validRows: Facility[];
  duplicates: { row: number; name: string; matchedWith: string }[];
  invalidCoordinates: { row: number; name: string; lat: unknown; lon: unknown }[];
  missingFields: { row: number; name: string; fields: string[] }[];
}
