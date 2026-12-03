import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, PhoneCall, ShieldAlert } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { fetchEmergencyContacts } from '../lib/directoryService';
import type { EmergencyContact } from '../types/database';

export const EmergencyContactsPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchEmergencyContacts().then((list) => {
      setContacts(list);
      setLoading(false);
    });
  }, []);

  const content = (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0B1730] text-white p-6 sm:p-8 shadow-elevated">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#E5484D]/20 border border-[#E5484D]/40 px-3 py-1 text-xs font-bold text-[#FCA5A5] mb-3">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{t.brand.madeFor}</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.emergency.title}</h1>
        <p className="text-sm text-slate-300 mt-1.5">{t.emergency.subtitle}</p>
      </div>

      {/* Permanent Safety Disclaimer */}
      <div className="rounded-2xl border-2 border-[#E5484D]/40 bg-[#E5484D]/10 p-4 sm:p-5 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
        <p className="text-sm font-semibold text-[#9E1C20] leading-relaxed">
          {t.emergency.permanentDisclaimer}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-40 rounded-2xl bg-white border border-[#E8EDF4] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="rounded-full bg-[#F4F7FB] border border-[#E8EDF4] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#123B69]">
                    {c.category}
                  </span>
                  {c.is_verified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#126B4D]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20A779]" />
                      {t.emergency.verifiedBadge}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-base font-bold text-[#182438]">
                  {language === 'hi' ? c.name_hi : c.name_en}
                </h2>
                <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                  {language === 'hi' ? c.description_hi : c.description_en}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E8EDF4] flex items-center justify-between gap-3">
                <div className="font-display text-xl font-bold text-[#0B1730] tracking-tight">
                  {c.phone_number}
                </div>
                <a
                  href={`tel:${c.phone_number.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-4 py-2 text-xs font-bold text-white transition shadow-sm"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{t.emergency.callNow}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (user) {
    return <AppShell>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-8">{content}</main>
      <Footer />
    </div>
  );
};
