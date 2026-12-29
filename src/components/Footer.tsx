import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { useApp } from '@/context/AppContext';
import { COPY } from '@/i18n/translations';

export function Footer() {
  const { language, currentUser } = useApp();
  const t = COPY[language];

  return (
    <footer className="bg-white border-t border-slate-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Safety Disclaimer */}
        <div className="pb-8 mb-8 border-b border-slate-200">
          <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
            <strong className="font-semibold text-slate-900">
              {language === 'bn' ? 'চিকিৎসা তথ্য সংক্রান্ত সতর্কতা: ' : 'Medical Information Notice: '}
            </strong>
            {t.disclaimer}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-slate-900 font-bold text-lg">
              <Logo className="w-7 h-7" />
              <span>MediFind BD</span>
            </Link>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{t.tagline}</p>
            <p className="mt-2 text-xs text-slate-500">
              {language === 'bn'
                ? 'বাংলাদেশ · বিডিটি (BDT) · এশিয়া/ঢাকা সময়'
                : 'Bangladesh · BDT · Asia/Dhaka'}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {language === 'bn' ? 'ডিরেক্টরি' : 'Directories'}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/facilities" className="hover:text-[#0B63CE]">{t.nav.hospitals}</Link></li>
              <li><Link to="/doctors" className="hover:text-[#0B63CE]">{t.nav.doctors}</Link></li>
              <li><Link to="/pharmacies" className="hover:text-[#0B63CE]">{t.nav.pharmacies}</Link></li>
              <li><Link to="/diagnostics" className="hover:text-[#0B63CE]">{t.nav.diagnostics}</Link></li>
              <li><Link to="/blood-bank" className="hover:text-[#C81E1E]">{t.nav.bloodBank}</Link></li>
              <li><Link to="/map" className="hover:text-[#0B63CE]">{t.nav.map}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {language === 'bn' ? 'প্ল্যাটফর্ম' : 'Platform'}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/emergency" className="hover:text-[#C81E1E]">{t.nav.emergency}</Link></li>
              <li><Link to="/analytics" className="hover:text-[#0B63CE]">{t.nav.analytics}</Link></li>
              <li><Link to="/about" className="hover:text-[#0B63CE]">{t.nav.about}</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#0B63CE]">{t.nav.dashboard}</Link></li>
              <li>
                <Link to="/admin" className="hover:text-[#0B63CE]">
                  {currentUser?.role === 'admin' ? t.nav.admin : `${t.nav.admin} (Moderation)`}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {language === 'bn' ? 'প্রাথমিক তথ্য উৎস' : 'Reference Sources'}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <a
                  href="https://hris.mohfw.gov.bd/public/facility-registry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0B63CE]"
                >
                  DGHS Facility Registry
                </a>
              </li>
              <li>
                <a
                  href="https://en.info.shr.dghs.gov.bd/documentation_introduction/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0B63CE]"
                >
                  DGHS Shared Health Record Docs
                </a>
              </li>
              <li>
                <a
                  href="https://www.openstreetmap.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0B63CE]"
                >
                  OpenStreetMap Contributors
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} MediFind BD. {language === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত।' : 'Public healthcare discovery platform.'}</p>
          <p>
            {language === 'bn'
              ? 'জরুরি অবস্থায় জাতীয় জরুরি সেবা ৯৯৯-এ কল করুন।'
              : 'For emergencies in Bangladesh, dial 999.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
