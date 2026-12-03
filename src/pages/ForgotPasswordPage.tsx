import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';

export const ForgotPasswordPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { sendPasswordReset, isConfigured } = useAuth();
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      notify('error', t.common.required);
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
      notify(
        'success',
        language === 'hi'
          ? 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है।'
          : 'Password recovery link sent to your email.'
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#E8EDF4] shadow-elevated p-6 sm:p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold text-[#0B1730]">{t.auth.forgotTitle}</h1>
          <p className="text-sm text-[#64748B]">{t.auth.forgotSubtitle}</p>

          {sent ? (
            <div className="rounded-xl bg-[#20A779]/10 border border-[#20A779]/30 p-4 text-sm text-[#126B4D]">
              {language === 'hi'
                ? 'यदि यह ईमेल पंजीकृत है, तो रिकवरी लिंक भेज दिया गया है।'
                : 'If an account exists for this email, a secure recovery link has been dispatched.'}
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="resident@example.com"
                  className="w-full rounded-xl border border-[#E8EDF4] pl-9 pr-3 py-2.5 text-sm focus:border-[#2878F0] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full rounded-xl bg-[#2878F0] hover:bg-[#123B69] text-white font-bold py-3 text-sm transition disabled:opacity-50"
              >
                {submitting ? t.common.loading : t.auth.sendResetBtn}
              </button>
            </form>
          )}

          <div className="text-center">
            <Link to="/login" className="text-xs font-semibold text-[#2878F0] hover:underline">
              {t.auth.backToLogin}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};
