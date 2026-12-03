import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, Shield, Lock, FileText } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useLanguage } from '../i18n/LanguageContext';

export const AboutPage: React.FC = () => {
  const { language, t } = useLanguage();
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 py-12 space-y-8">
        <div className="rounded-3xl bg-[#0B1730] text-white p-8 sm:p-10 shadow-elevated">
          <div className="text-xs font-bold uppercase tracking-widest text-[#35C6D9]">{t.brand.madeFor}</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-2">{t.nav.aboutUs}</h1>
          <p className="text-slate-300 mt-3 leading-relaxed">
            {language === 'hi'
              ? 'जलअलर्ट जबलपुर (JalAlert – Jabalpur) एक सामुदायिक नागरिक-तकनीक मंच है जो जबलपुर जिले के शहरी वार्डों और ग्रामीण ग्राम पंचायतों के निवासियों को जलभराव की सूचना देने, सुरक्षित मार्ग खोजने और सहायता अनुरोध ट्रैक करने में सक्षम बनाता है।'
              : 'JalAlert – Jabalpur is a community-powered civic-tech platform enabling residents across Jabalpur’s 79 municipal wards and 7 rural development blocks to report waterlogging, monitor neighbourhood alerts, plan safer routes, and track civic assistance requests.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: language === 'hi' ? 'शहरी एवं ग्रामीण समन्वय' : 'Urban & Rural Coverage',
              desc:
                language === 'hi'
                  ? 'नगर निगम जबलपुर के 79 वार्डों के साथ-साथ पाटन, सिहोरा, मझौली, पनागर, शाहपुरा, कुंडम और जबलपुर ब्लॉक की ग्राम पंचायतों के लिए निर्मित।'
                  : 'Built equally for Jabalpur Municipal Corporation wards and rural Gram Panchayats across Patan, Sihora, Majholi, Panagar, Shahpura, Kundam, and Jabalpur blocks.',
            },
            {
              title: language === 'hi' ? 'सत्यापित एवं पारदर्शी डेटा' : 'Authentic & Transparent Data',
              desc:
                language === 'hi'
                  ? 'हम कभी भी काल्पनिक रिपोर्ट, नकली आँकड़े या कृत्रिम रिस्पॉन्डर गतिविधि प्रदर्शित नहीं करते।'
                  : 'We never fabricate live reports, user statistics, municipal partnerships, or simulated responder GPS movement.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card">
              <CheckCircle2 className="w-5 h-5 text-[#2878F0] mb-2" />
              <h2 className="font-display font-bold text-lg text-[#182438]">{item.title}</h2>
              <p className="text-sm text-[#64748B] mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { language, t } = useLanguage();
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12 space-y-6">
        <div className="rounded-2xl bg-white border border-[#E8EDF4] p-8 shadow-card space-y-5">
          <h1 className="font-display text-3xl font-bold text-[#0B1730]">{t.footer.contact}</h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            {language === 'hi'
              ? 'नागरिक जलभराव रिपोर्ट या सहायता अनुरोध के लिए कृपया साइन इन करके सीधे प्लेटफॉर्म के माध्यम से अनुरोध दर्ज करें। तत्काल आपातकाल के लिए आधिकारिक हेल्पलाइन नंबरों पर कॉल करें।'
              : 'For civic waterlogging reports or assistance requests, please sign in and submit through the platform. For immediate danger, always call official emergency services directly.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-4 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#2878F0] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-[#182438]">{t.auth.district}</div>
                <div className="text-sm text-[#64748B] mt-0.5">Jabalpur, Madhya Pradesh, India</div>
              </div>
            </div>
            <div className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-4 flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#2878F0] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-[#182438]">
                  {language === 'hi' ? 'सहायता पोर्टल' : 'Civic Support Desk'}
                </div>
                <Link to="/emergency" className="text-sm text-[#2878F0] font-semibold hover:underline mt-0.5 inline-block">
                  {t.nav.emergencyContacts} →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  const { language, t } = useLanguage();
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12">
        <div className="rounded-2xl bg-white border border-[#E8EDF4] p-8 shadow-card space-y-5">
          <div className="flex items-center gap-2.5 text-[#2878F0]">
            <Lock className="w-6 h-6" />
            <h1 className="font-display text-3xl font-bold text-[#0B1730]">{t.footer.privacy}</h1>
          </div>
          <div className="space-y-4 text-sm text-[#64748B] leading-relaxed">
            <p>
              {language === 'hi'
                ? '1. न्यूनतम आवश्यक डेटा: जलअलर्ट केवल रिपोर्टिंग, पड़ोस अलर्ट और सहायता समन्वय के लिए आवश्यक जानकारी एकत्र करता है।'
                : '1. Data Minimization: JalAlert collects only the personal information required for civic waterlogging reporting, neighbourhood alerts, and assistance tracking.'}
            </p>
            <p>
              {language === 'hi'
                ? '2. निजी संपर्क सुरक्षा: आपका मोबाइल नंबर, ईमेल और घर का पता कभी भी सार्वजनिक मानचित्र पर प्रकाशित नहीं किया जाता है। केवल अधिकृत प्रशासनिक कर्मचारी और आवंटित रिस्पॉन्डर ही सहायता अनुरोध से जुड़े विवरण देख सकते हैं।'
                : '2. Private Contact Isolation: Your mobile number, email address, and residential street address are never published on the public map. Phone numbers are isolated behind Row Level Security policies.'}
            </p>
            <p>
              {language === 'hi'
                ? '3. अनुमति-आधारित GPS: स्थान पहचान और लाइव रिस्पॉन्डर GPS साझाकरण केवल आपकी स्पष्ट अनुमति से सक्रिय होता है और कार्य पूर्ण होने पर स्वतः बंद हो जाता है।'
                : '3. Permission-Based GPS: Browser geolocation is requested only when you explicitly initiate it, and responder live GPS sharing stops automatically when an assignment is completed.'}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const TermsPage: React.FC = () => {
  const { language, t } = useLanguage();
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12">
        <div className="rounded-2xl bg-white border border-[#E8EDF4] p-8 shadow-card space-y-5">
          <div className="flex items-center gap-2.5 text-[#2878F0]">
            <FileText className="w-6 h-6" />
            <h1 className="font-display text-3xl font-bold text-[#0B1730]">{t.footer.terms}</h1>
          </div>
          <div className="space-y-4 text-sm text-[#64748B] leading-relaxed">
            <div className="rounded-xl bg-[#E5484D]/10 border border-[#E5484D]/30 p-4 text-[#9E1C20] font-medium flex items-start gap-2.5">
              <Shield className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{t.emergency.permanentDisclaimer}</span>
            </div>
            <p>
              {language === 'hi'
                ? '1. सटीक रिपोर्टिंग: उपयोगकर्ताओं से अपेक्षा की जाती है कि वे केवल वास्तविक जलभराव और नागरिक समस्याओं की सूचना दें। भ्रामक या झूठी रिपोर्ट अस्वीकृत की जा सकती हैं और खाते निलंबित किए जा सकते हैं।'
                : '1. Honest Reporting: Users agree to submit accurate waterlogging reports and civic assistance requests. False or abusive submissions may be rejected and accounts suspended.'}
            </p>
            <p>
              {language === 'hi'
                ? '2. मार्ग सलाह: सुरक्षित मार्ग सहायता केवल ओपनस्ट्रीटमैप मार्गों और दर्ज जलभराव रिपोर्टों का मिलान करती है; यह किसी भी सड़क के पूरी तरह सुरक्षित होने की गारंटी नहीं देती।'
                : '2. Route Advisory: Safe Route Assistance cross-references OpenStreetMap routes against recorded reports and does not guarantee safe passage.'}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};
