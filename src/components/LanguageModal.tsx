import React from 'react';
import { Globe2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BrandLogo } from './BrandLogo';

export const LanguageModal: React.FC = () => {
  const { showFirstVisitModal, language, confirmFirstVisitLanguage, setLanguage, t } = useLanguage();

  if (!showFirstVisitModal) return null;

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-[#0B1730]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E8EDF4] shadow-elevated p-6 sm:p-8">
        <div className="flex items-center justify-between mb-5">
          <BrandLogo variant="horizontal-light" />
          <Globe2 className="w-6 h-6 text-[#2878F0]" />
        </div>

        <h2 id="lang-modal-title" className="font-display text-xl font-bold text-[#182438]">
          {t.lang.chooseTitle}
        </h2>
        <p className="text-sm text-[#64748B] mt-1.5 leading-relaxed">
          {t.lang.chooseSubtitle}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`rounded-xl border-2 p-4 text-left transition ${
              language === 'en'
                ? 'border-[#2878F0] bg-[#F4F7FB] shadow-sm'
                : 'border-[#E8EDF4] hover:border-[#2878F0]/40'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Default</div>
            <div className="font-display text-lg font-bold text-[#182438] mt-0.5">English</div>
            <div className="text-xs text-[#64748B] mt-1">Jabalpur Civic Platform</div>
          </button>

          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`rounded-xl border-2 p-4 text-left transition ${
              language === 'hi'
                ? 'border-[#2878F0] bg-[#F4F7FB] shadow-sm'
                : 'border-[#E8EDF4] hover:border-[#2878F0]/40'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">देवनागरी</div>
            <div className="font-display text-lg font-bold text-[#182438] mt-0.5">हिन्दी</div>
            <div className="text-xs text-[#64748B] mt-1">जबलपुर नागरिक मंच</div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => confirmFirstVisitLanguage(language)}
          className="mt-6 w-full rounded-xl bg-[#2878F0] hover:bg-[#123B69] text-white font-semibold py-3 px-4 transition shadow-sm"
        >
          {t.lang.continueBtn}
        </button>
      </div>
    </div>
  );
};
