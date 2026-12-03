import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

interface MarkerPoint {
  id: string;
  label: string;
  cx: number;
  cy: number;
  color: string;
}

const JABALPUR_ILLUSTRATION_NODES: MarkerPoint[] = [
  { id: 'adhartal', label: 'Adhartal', cx: 245, cy: 96, color: '#35C6D9' },
  { id: 'vijaynagar', label: 'Vijay Nagar', cx: 168, cy: 138, color: '#2878F0' },
  { id: 'wrighttown', label: 'Wright Town', cx: 215, cy: 184, color: '#35C6D9' },
  { id: 'ranjhi', label: 'Ranjhi', cx: 332, cy: 122, color: '#2878F0' },
  { id: 'madanmahal', label: 'Madan Mahal', cx: 175, cy: 205, color: '#E7B93E' },
  { id: 'sadar', label: 'Sadar', cx: 266, cy: 206, color: '#20A779' },
  { id: 'gwarighat', label: 'Gwarighat', cx: 210, cy: 288, color: '#35C6D9' },
  { id: 'bhedaghat', label: 'Bhedaghat', cx: 74, cy: 256, color: '#2878F0' },
];

export const JabalpurHeroIllustration: React.FC = () => {
  const { language } = useLanguage();

  return (
    <div className="relative rounded-2xl border border-white/10 bg-[#0D1E40]/80 backdrop-blur-md p-4 sm:p-5 overflow-hidden shadow-elevated">
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 mb-3">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#35C6D9] animate-pulse" />
          {language === 'hi' ? 'जबलपुर जिला भौगोलिक नेटवर्क' : 'Jabalpur District Spatial Grid'}
        </span>
        <span className="text-[#35C6D9]">23.1686° N, 79.9339° E</span>
      </div>

      <svg
        viewBox="0 0 420 330"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        role="img"
        aria-label="Geographical illustration of Jabalpur district and Narmada river"
      >
        <defs>
          <radialGradient id="heroGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#2878F0" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0B1730" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="narmadaFlow" x1="20" y1="265" x2="395" y2="295" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#35C6D9" stopOpacity="0.25" />
            <stop offset="50%" stopColor="#35C6D9" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#2878F0" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        <rect width="420" height="330" rx="16" fill="url(#heroGlow)" />

        {/* Topographic District Contours */}
        <path
          d="M42 150C55 78 122 36 218 42C312 48 378 102 384 182C390 258 320 302 222 308C124 314 30 232 42 150Z"
          stroke="#35C6D9"
          strokeOpacity="0.16"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <path
          d="M84 156C96 104 148 72 220 76C290 80 342 122 346 180C350 238 292 272 218 276C144 280 72 214 84 156Z"
          stroke="#2878F0"
          strokeOpacity="0.26"
          strokeWidth="1.2"
        />
        <path
          d="M126 164C136 128 172 106 222 110C268 114 302 142 304 182C306 220 268 242 218 246C168 248 116 202 126 164Z"
          stroke="#35C6D9"
          strokeOpacity="0.28"
          strokeWidth="1"
        />

        {/* Arterial road network lines */}
        <path
          d="M74 256 L175 205 L215 184 L245 96 M168 138 L215 184 L266 206 L332 122 M215 184 L210 288"
          stroke="#94A3B8"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Narmada River southern flow */}
        <path
          d="M18 272 C85 245, 138 308, 210 288 C275 270, 326 305, 404 284"
          stroke="url(#narmadaFlow)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <text x="278" y="313" fill="#35C6D9" fillOpacity="0.7" fontSize="10" fontWeight="600" letterSpacing="1.6">
          NARMADA RIVER
        </text>

        {/* Location markers */}
        {JABALPUR_ILLUSTRATION_NODES.map((node, idx) => (
          <g key={node.id}>
            <circle
              cx={node.cx}
              cy={node.cy}
              r={idx % 2 === 0 ? 11 : 8}
              fill={node.color}
              fillOpacity="0.18"
            />
            <circle cx={node.cx} cy={node.cy} r="4" fill={node.color} stroke="#0B1730" strokeWidth="1.5" />
            <text
              x={node.cx + 7}
              y={node.cy + 3}
              fill="#E2E8F0"
              fontSize="9.5"
              fontWeight="600"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/10 pt-2.5">
        <span>{language === 'hi' ? '79 नगर निगम वार्ड • 7 ग्रामीण विकासखंड' : '79 JMC Wards • 7 Rural Blocks'}</span>
        <span className="text-slate-300 font-medium">
          {language === 'hi' ? 'संदर्भ मानचित्र चित्रण' : 'Reference Network Map'}
        </span>
      </div>
    </div>
  );
};
