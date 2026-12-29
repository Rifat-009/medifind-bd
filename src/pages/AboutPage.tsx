import { ExternalLink } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { COPY } from '@/i18n/translations';

export default function AboutPage() {
  const { language } = useApp();
  const t = COPY[language];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900">
          {language === 'bn' ? 'MediFind BD সম্পর্কে' : 'About MediFind BD'}
        </h1>
        <p className="text-lg text-slate-600 mt-2">{t.tagline}</p>
      </div>

      <section className="space-y-3 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-xl font-semibold text-slate-900">Mission & Safety Rules</h2>
        <p>{t.disclaimer}</p>
        <p>
          MediFind BD is designed for citizens, families, caregivers, rural residents, and travellers in Bangladesh to quickly locate hospitals, clinics, diagnostic centres, pharmacies, doctors, and official emergency contacts.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>We never diagnose diseases, prescribe medicines, or offer AI emergency triage.</li>
          <li>We never fabricate BMDC numbers, doctor credentials, medicine stock levels, or confirmed booking slots.</li>
          <li>Distance indicators strictly represent straight-line Haversine calculations unless a live routing service is linked externally.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">Data Sources & API Transparency</h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          The DGHS public facility registry website and the documented Shared Health Record (SHR) API are distinct systems. Accessing the documented SHR/registry API requires formal authorization credentials. MediFind BD never scrapes websites against their terms or bypasses authentication. Instead, it supports authorized CSV/JSON dataset imports with validation, duplicate detection, and source attribution.
        </p>
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {[
            {
              title: 'DGHS Public Facility Registry',
              url: 'https://hris.mohfw.gov.bd/public/facility-registry/',
              note: 'Primary official reference for Bangladesh health facilities.',
            },
            {
              title: 'Bangladesh Shared Health Record (SHR) Documentation',
              url: 'https://en.info.shr.dghs.gov.bd/documentation_introduction/',
              note: 'Technical reference; programmatic API requires authorized credentials.',
            },
            {
              title: 'OpenStreetMap',
              url: 'https://www.openstreetmap.org/',
              note: 'Supplementary map tiles and coordinates (no public Nominatim autocomplete queries).',
            },
          ].map((s) => (
            <div key={s.url} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{s.note}</p>
              </div>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B63CE] hover:underline shrink-0"
              >
                <span>Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-xl font-semibold text-slate-900">Architecture & Security</h2>
        <p>
          The frontend is built with React, Vite, TypeScript, Tailwind CSS, Leaflet/OpenStreetMap, and Apache ECharts, configured for static hosting on GitHub Pages. Persistent multi-user data, authentication, storage, and administrative role checks run through Supabase PostgreSQL with Row Level Security (RLS) policies — never frontend-only checks.
        </p>
      </section>
    </div>
  );
}
