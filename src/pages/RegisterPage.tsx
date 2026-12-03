import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { BrandLogo } from '../components/BrandLogo';
import { LocationSelector, type LocationSelectionValue } from '../components/LocationSelector';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  normalizeIndianMobile,
  validateEmail,
  validateIndianMobile,
  validatePinCode,
} from '../lib/validation';
import type { Language } from '../types/database';

export const RegisterPage: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { signUpResident, isConfigured } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(language);
  const [district] = useState('Jabalpur');
  const [locationVal, setLocationVal] = useState<LocationSelectionValue>({
    locationType: 'urban',
    wardNumber: null,
    villageName: '',
    gramPanchayat: '',
    blockName: 'Jabalpur',
    locality: '',
    pinCode: '',
  });
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !mobile.trim() || !password || !locationVal.locality.trim()) {
      notify('error', t.common.required);
      return;
    }
    if (!validateIndianMobile(mobile)) {
      notify('error', t.common.invalidMobile);
      return;
    }
    if (!email.trim()) {
      notify(
        'error',
        language === 'hi'
          ? 'पासवर्ड साइन-अप के लिए ईमेल पता आवश्यक है।'
          : 'Please enter an email address for password-based account creation.'
      );
      return;
    }
    if (!validateEmail(email)) {
      notify('error', t.common.error);
      return;
    }
    if (password.length < 6) {
      notify('error', t.common.passwordMin);
      return;
    }
    if (password !== confirmPassword) {
      notify('error', t.common.passwordMismatch);
      return;
    }
    if (locationVal.pinCode && !validatePinCode(locationVal.pinCode)) {
      notify('error', t.common.invalidPin);
      return;
    }
    if (locationVal.locationType === 'urban' && !locationVal.wardNumber) {
      notify(
        'error',
        language === 'hi' ? 'कृपया अपना नगर निगम वार्ड चुनें।' : 'Please select your Municipal Ward.'
      );
      return;
    }
    if (locationVal.locationType === 'rural' && !locationVal.villageName.trim()) {
      notify(
        'error',
        language === 'hi' ? 'कृपया अपने गाँव का नाम दर्ज करें।' : 'Please enter or select your village.'
      );
      return;
    }
    if (!agreedTerms) {
      notify(
        'error',
        language === 'hi'
          ? 'कृपया सेवा की शर्तों और गोपनीयता नीति से सहमत हों।'
          : 'Please accept the Terms of Service and Privacy Policy.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await signUpResident({
        fullName: fullName.trim(),
        mobile: normalizeIndianMobile(mobile),
        email: email.trim(),
        password,
        preferredLanguage,
        district,
        locationType: locationVal.locationType,
        wardNumber: locationVal.wardNumber,
        villageName: locationVal.villageName,
        gramPanchayat: locationVal.gramPanchayat,
        blockName: locationVal.blockName,
        locality: locationVal.locality,
        pinCode: locationVal.pinCode,
      });

      setLanguage(preferredLanguage);

      if (res.needsEmailConfirm) {
        notify(
          'success',
          language === 'hi'
            ? 'खाता बन गया! कृपया लॉग इन करने से पहले अपना ईमेल सत्यापित करें।'
            : 'Account created! Please verify your email link before signing in.'
        );
        navigate('/login');
      } else {
        notify(
          'success',
          language === 'hi' ? 'जलअलर्ट में आपका स्वागत है!' : 'Welcome to JalAlert Jabalpur!'
        );
        navigate('/dashboard');
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-2xl w-full px-4 py-8 sm:py-12">
        <div className="rounded-3xl bg-white border border-[#E8EDF4] shadow-elevated p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <BrandLogo variant="horizontal-light" />
            <button
              type="button"
              onClick={() => {
                const next = language === 'en' ? 'hi' : 'en';
                setLanguage(next);
                setPreferredLanguage(next);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EDF4] bg-[#F4F7FB] px-3 py-1.5 text-xs font-bold text-[#182438]"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#2878F0]" />
              <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[#0B1730]">{t.auth.registerTitle}</h1>
            <p className="text-sm text-[#64748B] mt-1">{t.auth.registerSubtitle}</p>
          </div>

          {!isConfigured && (
            <div className="rounded-xl bg-[#E7B93E]/15 border border-[#E7B93E]/40 p-3.5 text-xs text-[#7A5B00]">
              {t.auth.supabaseMissing}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.mobile} *
                </label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.emailOptional}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.preferredLang}
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => {
                    const lang = e.target.value as Language;
                    setPreferredLanguage(lang);
                    setLanguage(lang);
                  }}
                  className="w-full rounded-xl border border-[#E8EDF4] bg-white px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.password} *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#E8EDF4] px-3 pr-10 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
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

              <div>
                <label className="block text-xs font-semibold text-[#182438] mb-1">
                  {t.auth.confirmPassword} *
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#123B69]">
                  {t.auth.district}: {district}
                </span>
              </div>
              <LocationSelector value={locationVal} onChange={setLocationVal} />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#64748B] cursor-pointer">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 rounded border-[#CBD5E1] text-[#2878F0]"
              />
              <span>
                {t.auth.agreeTerms}{' '}
                <Link to="/terms" className="text-[#2878F0] hover:underline">
                  {t.footer.terms}
                </Link>{' '}
                &{' '}
                <Link to="/privacy" className="text-[#2878F0] hover:underline">
                  {t.footer.privacy}
                </Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full rounded-xl bg-[#2878F0] hover:bg-[#123B69] text-white font-bold py-3 text-sm transition shadow-sm disabled:opacity-50"
            >
              {submitting ? t.common.loading : t.auth.registerBtn}
            </button>
          </form>

          <p className="text-center text-xs text-[#64748B]">
            {t.auth.alreadyHaveAccount}{' '}
            <Link to="/login" className="font-bold text-[#2878F0] hover:underline">
              {t.nav.login}
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
};
