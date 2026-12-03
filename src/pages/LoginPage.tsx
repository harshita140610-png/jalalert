import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe2, Lock, Mail, Phone, Shield } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { normalizeIndianMobile, validateEmail, validateIndianMobile } from '../lib/validation';

const REMEMBER_EMAIL_KEY = 'jalalert_remembered_email';

export const LoginPage: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { signInWithEmail, sendMobileOtp, verifyMobileOtp, isConfigured, user, role } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBER_EMAIL_KEY) || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY)));

  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fromPath = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (user) {
      if (role === 'admin' || role === 'municipal_staff') navigate('/admin', { replace: true });
      else if (role === 'responder') navigate('/responder', { replace: true });
      else navigate(fromPath || '/dashboard', { replace: true });
    }
  }, [user, role, navigate, fromPath]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      notify('error', t.common.required);
      return;
    }
    if (!validateEmail(email)) {
      notify('error', t.common.error);
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
      notify('success', language === 'hi' ? 'सफलतापूर्वक लॉग इन हुए।' : 'Signed in successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async () => {
    if (!validateIndianMobile(mobile)) {
      notify('error', t.common.invalidMobile);
      return;
    }
    setSubmitting(true);
    try {
      await sendMobileOtp(normalizeIndianMobile(mobile));
      setOtpSent(true);
      notify(
        'info',
        language === 'hi' ? 'आपके मोबाइल पर OTP भेजा गया है।' : 'OTP sent to your mobile number.'
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpToken.trim()) {
      notify('error', t.common.required);
      return;
    }
    setSubmitting(true);
    try {
      await verifyMobileOtp(normalizeIndianMobile(mobile), otpToken);
      notify('success', language === 'hi' ? 'OTP सत्यापित हुआ।' : 'OTP verified.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#E8EDF4] shadow-elevated p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <BrandLogo variant="icon" />
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EDF4] bg-[#F4F7FB] px-3 py-1.5 text-xs font-bold text-[#182438] hover:border-[#2878F0] transition"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#2878F0]" />
              <span>{language === 'en' ? 'English | हिन्दी' : 'हिन्दी | English'}</span>
            </button>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[#0B1730]">{t.auth.userLoginTitle}</h1>
            <p className="text-sm text-[#64748B] mt-1">{t.auth.userLoginSubtitle}</p>
          </div>

          {!isConfigured && (
            <div className="rounded-xl bg-[#E7B93E]/15 border border-[#E7B93E]/40 p-3.5 text-xs text-[#7A5B00]">
              {t.auth.supabaseMissing}
            </div>
          )}

          {/* Method Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-[#F4F7FB] p-1 border border-[#E8EDF4]">
            <button
              type="button"
              onClick={() => setTab('email')}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                tab === 'email' ? 'bg-white text-[#0B1730] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              {t.auth.emailTab}
            </button>
            <button
              type="button"
              onClick={() => setTab('otp')}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                tab === 'otp' ? 'bg-white text-[#0B1730] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              {t.auth.otpTab}
            </button>
          </div>

          {tab === 'email' ? (
            <form onSubmit={(e) => void handleEmailSignIn(e)} className="space-y-4">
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
                    placeholder="resident@example.com"
                    className="w-full rounded-xl border border-[#E8EDF4] bg-white pl-9 pr-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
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
                    className="w-full rounded-xl border border-[#E8EDF4] bg-white pl-9 pr-10 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-2.5 text-[#64748B] hover:text-[#182438]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 text-[#64748B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#2878F0]"
                  />
                  <span>{t.auth.rememberMe}</span>
                </label>

                <Link to="/forgot-password" className="font-semibold text-[#2878F0] hover:underline">
                  {t.auth.forgotPassword}
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full rounded-xl bg-[#2878F0] hover:bg-[#123B69] text-white font-bold py-3 text-sm transition shadow-sm disabled:opacity-50"
              >
                {submitting ? t.common.loading : t.auth.signInBtn}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.mobile}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full rounded-xl border border-[#E8EDF4] bg-white pl-9 pr-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                  />
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="block text-xs font-semibold text-[#182438] mb-1">
                    {t.auth.otpCode}
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpToken}
                    onChange={(e) => setOtpToken(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm tracking-widest font-bold focus:border-[#2878F0] focus:outline-none"
                  />
                </div>
              )}

              {!otpSent ? (
                <button
                  type="button"
                  onClick={() => void handleSendOtp()}
                  disabled={submitting || !isConfigured}
                  className="w-full rounded-xl bg-[#2878F0] hover:bg-[#123B69] text-white font-bold py-3 text-sm transition disabled:opacity-50"
                >
                  {submitting ? t.common.loading : t.auth.sendOtp}
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={submitting || !isConfigured}
                    className="w-full rounded-xl bg-[#20A779] hover:bg-[#126B4D] text-white font-bold py-3 text-sm transition disabled:opacity-50"
                  >
                    {submitting ? t.common.loading : t.auth.verifyOtp}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSendOtp()}
                    className="w-full text-xs font-semibold text-[#2878F0] hover:underline py-1"
                  >
                    {t.auth.sendOtp}
                  </button>
                </div>
              )}
            </form>
          )}

          <div className="pt-4 border-t border-[#E8EDF4] space-y-3 text-center text-xs">
            <div className="text-[#64748B]">
              {t.auth.noAccount}{' '}
              <Link to="/register" className="font-bold text-[#2878F0] hover:underline">
                {t.auth.createAccount}
              </Link>
            </div>
            <div>
              <Link
                to="/admin-login"
                className="inline-flex items-center gap-1.5 font-semibold text-[#123B69] hover:text-[#2878F0]"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{t.auth.adminLink}</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};
