/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0B1730',
          deep: '#123B69',
          blue: '#2878F0',
          aqua: '#35C6D9',
          soft: '#F4F7FB',
          grey: '#E8EDF4',
          ink: '#182438',
          muted: '#64748B',
        },
        status: {
          critical: '#E5484D',
          heavy: '#F08A35',
          moderate: '#E7B93E',
          resolved: '#20A779',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(11, 23, 48, 0.06), 0 2px 6px -1px rgba(11, 23, 48, 0.04)',
        elevated: '0 14px 36px -6px rgba(11, 23, 48, 0.14), 0 4px 12px -2px rgba(11, 23, 48, 0.06)',
      },
      keyframes: {
        rainFall: {
          '0%': { transform: 'translateY(-20px)', opacity: '0' },
          '25%': { opacity: '0.55' },
          '100%': { transform: 'translateY(110vh)', opacity: '0' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.85)', opacity: '0.75' },
          '70%': { transform: 'scale(2.1)', opacity: '0' },
          '100%': { transform: 'scale(2.1)', opacity: '0' },
        },
      },
      animation: {
        rain: 'rainFall 2.4s linear infinite',
        pulseRing: 'pulseRing 2.6s cubic-bezier(0.24, 0, 0.38, 1) infinite',
      },
    },
  },
  plugins: [],
};
