import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';

export const AdminLoginPage: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { signInStaffPortal, isConfigured } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      notify('error', t.common.required);
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signInStaffPortal(email, password);
      notify('success', language === 'hi' ? 'प्रवेश सत्यापित हुआ।' : 'Access verified.');
      if (profile.role === 'responder') {
        navigate('/responder', { replace: true });
      } else {
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.unauthorized);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1730]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#E8EDF4] shadow-elevated p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0B1730] px-3 py-1 text-xs font-bold text-[#35C6D9]">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.nav.adminPortal}</span>
            </div>
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EDF4] bg-[#F4F7FB] px-3 py-1.5 text-xs font-bold text-[#182438]"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#2878F0]" />
              <span>{language === 'en' ? 'हिन्दी' : 'EN'}</span>
            </button>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[#0B1730]">{t.auth.adminLoginTitle}</h1>
            <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{t.auth.adminLoginSubtitle}</p>
          </div>

          {!isConfigured && (
            <div className="rounded-xl bg-[#E7B93E]/15 border border-[#E7B93E]/40 p-3.5 text-xs text-[#7A5B00]">
              {t.auth.supabaseMissing}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#182438] mb-1">
                {t.auth.email}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] pl-9 pr-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#182438] mb-1">
                {t.auth.password}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] pl-9 pr-10 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-2.5 text-[#64748B]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-semibold text-[#2878F0] hover:underline">
                {t.auth.forgotPassword}
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full rounded-xl bg-[#0B1730] hover:bg-[#123B69] text-white font-bold py-3 text-sm transition disabled:opacity-50"
            >
              {submitting ? t.common.loading : t.auth.adminSignInBtn}
            </button>
          </form>

          <div className="pt-3 border-t border-[#E8EDF4] text-center">
            <Link to="/login" className="text-xs font-semibold text-[#64748B] hover:text-[#2878F0]">
              ← {t.auth.userLoginTitle}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};
