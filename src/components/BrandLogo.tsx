import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

interface BrandLogoProps {
  variant?: 'horizontal-light' | 'horizontal-dark' | 'icon';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal-light',
  className = '',
}) => {
  const { t } = useLanguage();
  const isDark = variant === 'horizontal-dark';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className="w-10 h-10 shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`jaGrad-${variant}`} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#35C6D9" />
            <stop offset="52%" stopColor="#2878F0" />
            <stop offset="100%" stopColor="#123B69" />
          </linearGradient>
        </defs>
        <rect
          width="64"
          height="64"
          rx="16"
          fill={isDark ? '#123B69' : '#0B1730'}
          stroke={isDark ? '#35C6D9' : 'none'}
          strokeOpacity={isDark ? 0.35 : 0}
          strokeWidth={isDark ? 1.5 : 0}
        />
        <path
          d="M32 10C32 10 15.5 26.8 15.5 38.4C15.5 47.6 22.9 55 32 55C41.1 55 48.5 47.6 48.5 38.4C48.5 26.8 32 10 32 10Z"
          fill={`url(#jaGrad-${variant})`}
        />
        <circle cx="32" cy="37.2" r="10.2" fill="#0B1730" fillOpacity="0.32" />
        <path
          d="M27.3 51.3C27.9 45.2 30.2 41.9 33.3 39C36.2 36.3 37.6 33.4 36 28.9"
          stroke="#FFFFFF"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <path
          d="M35.5 51.3C36 46.8 37.4 43.9 39.6 41.3"
          stroke="#35C6D9"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="32" cy="27.2" r="3.3" fill="#FFFFFF" />
        <circle cx="32" cy="27.2" r="1.4" fill="#2878F0" />
      </svg>

      {variant !== 'icon' && (
        <div className="leading-tight">
          <div className={`font-display text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-[#0B1730]'}`}>
            {t.brand.name}
            <span className={isDark ? 'text-[#35C6D9]' : 'text-[#2878F0]'}> • {t.brand.city}</span>
          </div>
          <div className={`text-[10px] font-semibold tracking-[0.16em] uppercase ${isDark ? 'text-slate-300' : 'text-[#64748B]'}`}>
            {t.brand.tagline}
          </div>
        </div>
      )}
    </div>
  );
};
