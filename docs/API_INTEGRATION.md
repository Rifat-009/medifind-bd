# MediFind BD — Data Source & API Integration Guide

## 1. DGHS Facility Registry vs. Shared Health Record (SHR) API

- **Public web directory**: https://hris.mohfw.gov.bd/public/facility-registry/
- **Documented SHR API**: https://en.info.shr.dghs.gov.bd/documentation_introduction/

These are **not** the same interface. The documented registry/SHR API requires formal authorization credentials from the Directorate General of Health Services (DGHS), Ministry of Health and Family Welfare.

MediFind BD strictly adheres to:
- Never scraping restricted endpoints or bypassing authentication.
- Never calling undocumented APIs.
- Supporting authorized **CSV and JSON dataset imports** with duplicate detection, coordinate validation (`20.5–26.7°N`, `88.0–92.8°E`), missing-field reporting, and source attribution.

## 2. OpenStreetMap Usage Policy

- Map tiles are rendered with **Leaflet** using standard OpenStreetMap attribution.
- Public **Nominatim** is **never** called for autocomplete or repeated geocoding.
- Location search executes locally against cached facility records.
- Straight-line distances are calculated client-side via the Haversine formula; external OpenStreetMap / Google Maps links provide road routing.

## 3. Supabase Setup

1. Create a new project at https://supabase.com.
2. Execute `supabase/schema.sql` in the SQL Editor.
3. Execute `supabase/rls_policies.sql` in the SQL Editor.
4. Set repository / environment variables:
   - `VITE_SUPABASE_URL` — your project URL
   - `VITE_SUPABASE_ANON_KEY` — your **public anon key only**
5. Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code or GitHub Pages bundles.
6. Promote your trusted administrator account manually in SQL:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

## 4. Importing Datasets via CLI

```bash
npx tsx scripts/import_facilities.ts path/to/facilities.csv
```

Review `validated_facilities.json` and import via the Supabase Table Editor or Admin Console CSV/JSON Import tab.
