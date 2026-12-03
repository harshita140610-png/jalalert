import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Globe2, PhoneCall } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export const Footer: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { user } = useAuth();

  return (
    <footer className="bg-[#0B1730] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo variant="horizontal-dark" />
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              {t.brand.footerTagline}
            </p>
            <div className="inline-flex items-start gap-2.5 rounded-xl bg-[#123B69]/60 border border-[#35C6D9]/25 p-3.5 text-xs text-slate-200 max-w-lg">
              <AlertTriangle className="w-4 h-4 text-[#E7B93E] shrink-0 mt-0.5" />
              <span>{t.footer.disclaimer}</span>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
              {t.brand.name}
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-[#35C6D9] transition">{t.footer.about}</Link>
              </li>
              <li>
                <a href="/#features" className="hover:text-[#35C6D9] transition">{t.footer.features}</a>
              </li>
              <li>
                <Link to="/map" className="hover:text-[#35C6D9] transition">{t.nav.liveMap}</Link>
              </li>
              <li>
                <Link to="/routes" className="hover:text-[#35C6D9] transition">{t.nav.safeRoutes}</Link>
              </li>
              <li>
                <Link to="/admin-login" className="hover:text-[#35C6D9] transition">{t.nav.adminPortal}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
              {t.footer.contact}
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/emergency" className="inline-flex items-center gap-1.5 text-[#35C6D9] hover:underline font-medium">
                  <PhoneCall className="w-3.5 h-3.5" />
                  {t.footer.emergency}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#35C6D9] transition">{t.footer.contact}</Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#35C6D9] transition">{t.footer.privacy}</Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#35C6D9] transition">{t.footer.terms}</Link>
              </li>
            </ul>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'hi' : 'en', user?.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 transition"
              >
                <Globe2 className="w-3.5 h-3.5 text-[#35C6D9]" />
                {language === 'en' ? 'Switch to हिन्दी' : 'Switch to English'}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>© {new Date().getFullYear()} {t.brand.fullTitle}</div>
          <div>{t.brand.madeFor}</div>
        </div>
      </div>
    </footer>
  );
};
