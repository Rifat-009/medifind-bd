-- MediFind BD — Supabase Row Level Security Policies
-- Apply AFTER running supabase/schema.sql

alter table public.profiles enable row level security;
alter table public.facilities enable row level security;
alter table public.doctors enable row level security;
alter table public.pharmacies enable row level security;
alter table public.facility_services enable row level security;
alter table public.saved_facilities enable row level security;
alter table public.appointments enable row level security;
alter table public.user_submissions enable row level security;
alter table public.moderation_logs enable row level security;

-- Helper function to verify admin role strictly on the database side
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles: users read/update their own profile (cannot self-promote to admin)
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own non-role fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

-- Public read access to directory tables
create policy "Public read facilities"
  on public.facilities for select
  using (true);

create policy "Admin manage facilities"
  on public.facilities for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read doctors"
  on public.doctors for select
  using (true);

create policy "Admin manage doctors"
  on public.doctors for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read pharmacies"
  on public.pharmacies for select
  using (true);

create policy "Admin manage pharmacies"
  on public.pharmacies for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read facility services"
  on public.facility_services for select
  using (true);

create policy "Admin manage facility services"
  on public.facility_services for all
  using (public.is_admin())
  with check (public.is_admin());

-- Saved facilities: strictly private per user
create policy "Users manage own saved facilities"
  on public.saved_facilities for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Appointments: strictly private personal reminders per user
create policy "Users manage own appointments"
  on public.appointments for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User submissions: authenticated users submit and see their own; admins review all
create policy "Users view own submissions"
  on public.user_submissions for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Authenticated users submit corrections"
  on public.user_submissions for insert
  with check (auth.uid() = user_id);

create policy "Admins moderate submissions"
  on public.user_submissions for update
  using (public.is_admin())
  with check (public.is_admin());

-- Moderation logs: strictly admin only
create policy "Admins read moderation logs"
  on public.moderation_logs for select
  using (public.is_admin());

create policy "Admins insert moderation logs"
  on public.moderation_logs for insert
  with check (public.is_admin() and auth.uid() = admin_id);

-- Blood donors: public can ONLY see consenting donors; owners/admins manage their own records
alter table public.blood_donors enable row level security;

create policy "Public read consenting blood donors"
  on public.blood_donors for select
  using (public_consent = true or auth.uid() = user_id or public.is_admin());

create policy "Authenticated users register as blood donor"
  on public.blood_donors for insert
  with check (public_consent = true and (user_id is null or auth.uid() = user_id));

create policy "Donors update own record"
  on public.blood_donors for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

create policy "Donors delete own record"
  on public.blood_donors for delete
  using (auth.uid() = user_id or public.is_admin());
