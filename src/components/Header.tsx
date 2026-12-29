import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Globe, Menu, PhoneCall, User, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useApp } from '@/context/AppContext';
import { COPY } from '@/i18n/translations';
import { cn } from '@/lib/utils';

export function Header() {
  const { language, toggleLanguage, currentUser } = useApp();
  const t = COPY[language];
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/facilities', label: t.nav.hospitals },
    { to: '/doctors', label: t.nav.doctors },
    { to: '/pharmacies', label: t.nav.pharmacies },
    { to: '/blood-bank', label: t.nav.bloodBank },
    { to: '/map', label: t.nav.map },
    { to: '/emergency', label: t.nav.emergency, emergency: true },
  ];

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2.5 text-slate-900 font-bold text-lg tracking-tight whitespace-nowrap shrink-0"
        >
          <Logo className="w-8 h-8 shrink-0" />
          <span>MediFind BD</span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-600"
        >
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'py-1 border-b-2 transition-colors whitespace-nowrap shrink-0',
                  item.emergency
                    ? isActive
                      ? 'text-[#C81E1E] border-[#C81E1E] font-semibold'
                      : 'text-[#C81E1E] border-transparent hover:border-[#C81E1E]/50'
                    : isActive
                    ? 'text-[#0B63CE] border-[#0B63CE] font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch language to Bangla' : 'Switch language to English'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {currentUser ? (
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6] transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <User className="w-3.5 h-3.5" />
              <span>{t.nav.dashboard}</span>
            </Link>
          ) : (
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6] transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <span>{t.nav.signIn}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white">
          <nav
            aria-label="Mobile navigation"
            className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1"
          >
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={closeMenu}
                className={cn(
                  'px-3 py-3 rounded-lg text-sm font-medium transition-colors',
                  location.pathname === item.to
                    ? 'bg-slate-100 text-[#0B63CE] font-semibold'
                    : item.emergency
                    ? 'text-[#C81E1E] hover:bg-red-50'
                    : 'text-slate-700 hover:bg-slate-50'
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-slate-100" />
            <Link
              to="/diagnostics"
              onClick={closeMenu}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.nav.diagnostics}
            </Link>
            <Link
              to="/analytics"
              onClick={closeMenu}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.nav.analytics}
            </Link>
            <Link
              to="/about"
              onClick={closeMenu}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.nav.about}
            </Link>
            {currentUser?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={closeMenu}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.nav.admin}
              </Link>
            )}
            <div className="pt-3 flex flex-col sm:flex-row gap-2">
              <a
                href="tel:999"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-white bg-[#C81E1E] hover:bg-red-800 transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{t.sections.call999}</span>
              </a>
              <Link
                to={currentUser ? '/dashboard' : '/auth'}
                onClick={closeMenu}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-white bg-[#0B63CE] hover:bg-[#094FA6] transition-colors"
              >
                <span>{currentUser ? t.nav.dashboard : t.nav.signIn}</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
