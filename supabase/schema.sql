-- MediFind BD — Supabase PostgreSQL Schema
-- Run this in the Supabase SQL Editor before applying rls_policies.sql

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'bn')),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Automatically create a profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Healthcare Facilities
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_bn text,
  facility_type text not null check (facility_type in (
    'government_hospital','private_hospital','medical_college','clinic',
    'community_clinic','diagnostic_centre','specialized','pharmacy','other'
  )),
  ownership text not null check (ownership in ('Government','Private','NGO','Autonomous')),
  division text not null,
  district text not null,
  upazila text not null default '',
  address text not null default '',
  latitude double precision check (latitude is null or (latitude between 20.5 and 26.7)),
  longitude double precision check (longitude is null or (longitude between 88.0 and 92.8)),
  phone text,
  email text,
  website text,
  source_name text not null,
  source_url text not null,
  verification_status text not null default 'unverified' check (
    verification_status in ('verified','unverified','community_submitted','demo_sample')
  ),
  last_verified_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_facilities_division on public.facilities(division);
create index if not exists idx_facilities_district on public.facilities(district);
create index if not exists idx_facilities_type on public.facilities(facility_type);
create index if not exists idx_facilities_status on public.facilities(verification_status);

-- 3. Doctors
create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text not null,
  qualifications text,
  facility_id uuid references public.facilities(id) on delete set null,
  chamber_address text,
  phone text,
  source_url text not null,
  verification_status text not null default 'unverified' check (
    verification_status in ('verified','unverified','community_submitted','demo_sample')
  ),
  last_verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Pharmacies
create table if not exists public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  division text not null default '',
  district text not null,
  upazila text not null default '',
  phone text,
  latitude double precision check (latitude is null or (latitude between 20.5 and 26.7)),
  longitude double precision check (longitude is null or (longitude between 88.0 and 92.8)),
  source_url text not null,
  verification_status text not null default 'unverified' check (
    verification_status in ('verified','unverified','community_submitted','demo_sample')
  ),
  last_verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. Facility Services
create table if not exists public.facility_services (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete cascade,
  service_name text not null,
  confirmed_price_bdt numeric(10,2),
  verification_status text not null default 'unverified' check (
    verification_status in ('verified','unverified','community_submitted','demo_sample')
  ),
  source_url text not null,
  last_verified_at timestamptz
);

-- 6. Saved Facilities (per user)
create table if not exists public.saved_facilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  facility_id uuid not null references public.facilities(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, facility_id)
);

-- 7. Personal Appointment Reminders (NOT provider bookings)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  facility_id uuid references public.facilities(id) on delete set null,
  title text not null,
  appointment_date date not null,
  appointment_time time,
  notes text default '',
  status text not null default 'upcoming' check (status in ('upcoming','completed')),
  created_at timestamptz not null default now()
);

-- 8. User Correction Submissions
create table if not exists public.user_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  facility_id uuid references public.facilities(id) on delete set null,
  submission_type text not null,
  description text not null,
  suggested_value text default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

-- 9. Moderation Audit Logs
create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id),
  record_type text not null,
  record_id text not null,
  action text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- 10. Volunteer Blood Donors (consented public directory)
create table if not exists public.blood_donors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  blood_group text not null check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  division text not null,
  district text not null,
  upazila text not null default '',
  phone text not null,
  last_donation_date date,
  is_available boolean not null default true,
  public_consent boolean not null default false,
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_blood_donors_group on public.blood_donors(blood_group);
create index if not exists idx_blood_donors_division on public.blood_donors(division);
create index if not exists idx_blood_donors_district on public.blood_donors(district);
