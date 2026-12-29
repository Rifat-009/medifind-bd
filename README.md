# MediFind BD

<p align="center">
  <img src="./docs/assets/medifind-bd-banner.jpg" alt="MediFind BD — Bangladesh Healthcare Discovery Platform" width="100%" />
</p>

**Find Healthcare. Find Help. Stay Informed.**

A bilingual (**English & বাংলা**) public healthcare discovery and assistance web application for **Bangladesh**. Built to help citizens, families, caregivers, rural communities, and travellers quickly find verified hospitals, specialist doctors by disease, diagnostic centres, pharmacies, blood banks, volunteer blood donors, and official emergency helplines.

---

> **Medical Safety Disclaimer:** MediFind BD provides public healthcare directory information for discovery purposes only. It does not replace professional medical advice, diagnosis, or emergency dispatch. **For urgent emergencies in Bangladesh, dial `999`.**

---

## Key Features

- **Verified Hospital & Facility Directory (`/facilities`)**
  - 35 verified real Bangladesh government hospitals, medical colleges, specialized institutes, private hospitals, and diagnostic centres with English & Bangla names, addresses, coordinates, phones, and official source links.
  - Debounced search across English/Bangla names, districts, and upazilas, with filters by division, district, facility type, ownership, and verification status.
- **Verified Doctors by Disease & Condition (`/doctors`)**
  - 55 real, publicly listed specialist doctors sourced directly from official hospital directories (Evercare, United, Square, BIRDEM, Popular Diagnostic, Labaid, and Mount Adora).
  - Filter by **19 major disease & symptom categories** (Heart & Blood Pressure, Diabetes & Thyroid, Brain & Stroke, Kidney, Gastric & Liver, Asthma & TB, Cancer, Bone & Spine, Arthritis, Child Care, Pregnancy & Women Health, Skin & Allergy, Eye, ENT, Mental Health, Urology, Fever & Dengue, Blood Disorders, Dental & Surgery).
  - Complete with official chamber addresses, published schedules, direct `tel:` appointment call buttons, and regional appointment hotlines for all divisions outside Dhaka.
- **Blood Bank & Volunteer Donor Finder (`/blood-bank`)**
  - 15 verified Bangladesh blood banks and voluntary donor networks across all 8 divisions (Quantum Foundation, BDRCS, Badhan, Sandhani, Police Blood Bank, BSMMU, and regional Red Crescent centres).
  - Live volunteer blood donor registration and search with blood group filters (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), automatic 90-day donation eligibility calculation, explicit public consent, and owner/admin availability controls. No fictional donor records are fabricated.
- **Interactive Map Explorer (`/map`) & Working "Use My Location"**
  - Lazy-loaded **Leaflet + OpenStreetMap** map with category-styled markers, GPS accuracy radius circle, straight-line Haversine distance, and external OSM/Google Maps direction links.
  - Two-stage GPS lookup (high-accuracy with automatic network fallback), persistent saved location, clear/reset controls, and a one-click **Choose city** manual division fallback when browser GPS is blocked.
- **Live Free OpenStreetMap Overpass API**
  - Dynamically pulls real mapped hospitals, clinics, diagnostic labs, pharmacies, and doctor offices across any of Bangladesh's 8 divisions with a 6-hour client cache and mirror fallback — zero API keys required.
- **Pharmacies (`/pharmacies`) & Diagnostics (`/diagnostics`)**
  - Distance-sorted directories with strict honesty rules: no fabricated live medicine stock claims and no unconfirmed test prices.
- **Emergency Help Centre (`/emergency`)**
  - Mobile-first `tel:999` emergency call button and 7 official Bangladesh national helplines (`999`, `16263`, `333`, `16163`, `109`, `1090`, `106`).
- **Working Accounts & Personal Dashboard (`/auth` & `/dashboard`)**
  - Full **Sign In, Register, Profile Edit, and Password Reset** flow works immediately for every user:
    - **With Supabase configured:** full Supabase Cloud Auth with email verification and Row Level Security.
    - **Zero-config / GitHub Pages mode:** salted **SHA-256** browser-local accounts via the Web Crypto API (passwords are never stored in plain text), plus optional guest preview access.
  - Save favourite facilities/doctors/pharmacies, create personal appointment reminders (explicitly not provider bookings), and track submitted corrections.
- **Admin Moderation Console (`/admin`) & Public Analytics (`/analytics`)**
  - Facility CRUD, verification toggles, duplicate detector & merger, CSV/JSON validated import pipeline, moderation audit log, and 6 interactive Apache ECharts visualizations.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4, Lucide React |
| Routing | React Router v7 (`HashRouter` for seamless GitHub Pages SPA support) |
| Maps & Geolocation | Leaflet, OpenStreetMap, Overpass API (free, keyless), Browser Geolocation API |
| Data Visualization | Apache ECharts |
| Backend (Optional) | Supabase (PostgreSQL, Auth, Row Level Security) |
| Local Fallback Auth | Web Crypto API (salted SHA-256) + `localStorage` |
| CI/CD & Hosting | GitHub Actions & GitHub Pages |

---

## Data Honesty & Integrity Policy

- Zero fake hospital records, zero fabricated doctor names or BMDC numbers, zero invented individual blood donor profiles, and zero fake medicine stock or unconfirmed test prices.
- Straight-line distance is clearly labeled as straight-line (not live road travel time).
- Every verified institution, blood bank, emergency hotline, and specialist doctor links back to its official public source.

---

## Local Development

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/medifind-bd.git
cd medifind-bd

# 2. Install dependencies
npm install

# 3. Copy environment template (optional — app works out of the box without keys)
cp .env.example .env

# 4. Start the development server
npm run dev
```

### Verification Commands

```bash
npm run lint                       # TypeScript check (tsc --noEmit)
npx tsx scripts/verify_logic.ts    # Automated data & logic checks
npm run build                      # Production build to ./dist
```

---

## Optional Production Setup (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` and `supabase/rls_policies.sql` in the SQL Editor (includes `facilities`, `doctors`, `pharmacies`, `blood_donors`, `profiles`, `user_submissions`, and RLS policies).
3. Set these client environment variables (never expose the service-role key):
   ```env
   VITE_SUPABASE_URL="https://your-project.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-anon-public-key"
   ```
4. See `docs/API_INTEGRATION.md` for full API and data-sourcing details.

---

## Deploying to GitHub Pages

This project is pre-configured for **one-click GitHub Pages deployment**:

1. Push this repository to GitHub (`main` branch).
2. Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. *(Optional)* Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Secrets and variables → Actions**.
4. Every push to `main` automatically runs `.github/workflows/deploy.yml` (type-check → logic verification → build with `VITE_BASE_PATH=/<repo-name>/` → `404.html` & `.nojekyll` → deploy to GitHub Pages).

To build manually for a subpath locally:

```bash
VITE_BASE_PATH=/medifind-bd/ npm run build
```

---

## Project Structure

```text
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD pipeline
├── docs/
│   ├── API_INTEGRATION.md         # Free API & Supabase integration guide
│   └── assets/medifind-bd-banner.jpg
├── public/.nojekyll               # Ensures clean static asset serving
├── scripts/
│   ├── import_facilities.ts       # CLI CSV/JSON facility validator
│   └── verify_logic.ts            # Unit/logic checks (coords, blood bank, doctors)
├── src/
│   ├── components/                # Header, Footer, LeafletMap, LocationControl, OsmSyncBar
│   ├── context/AppContext.tsx     # State, auth, geolocation, OSM sync, Supabase hydration
│   ├── data/                      # Verified hospitals, doctors, blood banks, emergency lines
│   ├── i18n/translations.ts       # English & Bangla copy
│   ├── lib/                       # Supabase client, localAuth, Overpass API, import parser
│   ├── pages/                     # Home, Facilities, Doctors, BloodBank, Map, Emergency, Auth, Dashboard, Admin, Analytics
│   └── types/database.ts          # Shared TypeScript interfaces
├── supabase/
│   ├── schema.sql                 # PostgreSQL schema incl. blood_donors
│   └── rls_policies.sql           # Row Level Security policies
├── CONTRIBUTING.md                # Contribution guidelines
├── LICENSE                        # MIT License
└── vite.config.ts                 # Vite config with configurable base path
```

---

## Author & Contributions

**Project Creator & Lead Contributor**

- **Arafatullah Rifat** — Product vision, healthcare data verification requirements, Bangladesh-first UX direction, feature design (Blood Bank & Donor Finder, verified disease-based Doctor directory, geolocation flow, and bilingual EN/BN accessibility).
- **Email:** [arafatullahrifat09@gmail.com](mailto:arafatullahrifat09@gmail.com)

### How to Contribute

Contributions that improve public healthcare access in Bangladesh are warmly welcome!

1. Fork the repository and create a feature branch (`git checkout -b feature/your-improvement`).
2. Keep all facility, doctor, hotline, and blood bank records **strictly real and source-verified**.
3. Run `npm run lint`, `npx tsx scripts/verify_logic.ts`, and `npm run build` before opening a Pull Request.
4. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for full guidelines on reporting outdated hospital data, submitting translations, or adding regional directories.

---

## License

This project is licensed under the **MIT License** — see the [`LICENSE`](./LICENSE) file for full details.

Copyright © 2026 **Arafatullah Rifat**.
