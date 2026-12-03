import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Globe2, Menu, ShieldCheck, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export const Navbar: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { user, profile, role } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const handleLangToggle = () => {
    setLanguage(language === 'en' ? 'hi' : 'en', user?.id);
  };

  const dashboardPath =
    role === 'admin' || role === 'municipal_staff'
      ? '/admin'
      : role === 'responder'
      ? '/responder'
      : '/dashboard';

  return (
    <header className="sticky top-0 z-50 border-b border-[#E8EDF4]/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
            <BrandLogo variant="horizontal-light" />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#182438]">
            <Link
              to="/"
              className={`hover:text-[#2878F0] transition ${location.pathname === '/' ? 'text-[#2878F0]' : ''}`}
            >
              {t.nav.home}
            </Link>
            <Link
              to="/map"
              className={`hover:text-[#2878F0] transition ${location.pathname === '/map' ? 'text-[#2878F0]' : ''}`}
            >
              {t.nav.liveMap}
            </Link>
            <a href="/#how-it-works" className="hover:text-[#2878F0] transition">
              {t.nav.howItWorks}
            </a>
            <Link
              to="/about"
              className={`hover:text-[#2878F0] transition ${location.pathname === '/about' ? 'text-[#2878F0]' : ''}`}
            >
              {t.nav.aboutUs}
            </Link>
            <Link
              to="/emergency"
              className={`hover:text-[#E5484D] transition ${location.pathname === '/emergency' ? 'text-[#E5484D]' : ''}`}
            >
              {t.nav.emergencyContacts}
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              onClick={handleLangToggle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EDF4] bg-[#F4F7FB] px-3 py-1.5 text-xs font-bold text-[#182438] hover:border-[#2878F0] transition"
              aria-label="Switch language"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#2878F0]" />
              <span>{language === 'en' ? 'English | हिन्दी' : 'हिन्दी | English'}</span>
            </button>

            {user && profile ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1730] px-4 py-2 text-sm font-semibold text-white hover:bg-[#123B69] transition"
              >
                <ShieldCheck className="w-4 h-4 text-[#35C6D9]" />
                {t.nav.dashboard}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-[#182438] hover:bg-[#F4F7FB] transition"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-[#2878F0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#123B69] transition shadow-sm"
                >
                  {t.nav.getStarted}
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={handleLangToggle}
              className="rounded-lg border border-[#E8EDF4] bg-[#F4F7FB] px-2.5 py-1.5 text-xs font-bold text-[#182438]"
            >
              {language === 'en' ? 'हिन्दी' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-lg p-2 text-[#182438] hover:bg-[#F4F7FB]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E8EDF4] bg-white px-4 py-4 space-y-2 shadow-elevated">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#F4F7FB]">
            {t.nav.home}
          </Link>
          <Link to="/map" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#F4F7FB]">
            {t.nav.liveMap}
          </Link>
          <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#F4F7FB]">
            {t.nav.howItWorks}
          </a>
          <Link to="/about" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#F4F7FB]">
            {t.nav.aboutUs}
          </Link>
          <Link to="/emergency" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#E5484D] hover:bg-[#F4F7FB]">
            {t.nav.emergencyContacts}
          </Link>
          <div className="pt-2 border-t border-[#E8EDF4] flex flex-col gap-2">
            {user ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#0B1730] px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                {t.nav.dashboard}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#E8EDF4] px-4 py-2.5 text-center text-sm font-semibold text-[#182438]"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#2878F0] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  {t.nav.getStarted}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
