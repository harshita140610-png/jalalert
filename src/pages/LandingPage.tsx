import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Compass,
  Droplets,
  LifeBuoy,
  Map as MapIcon,
  MapPin,
  Radio,
  Route,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { JabalpurHeroIllustration } from '../components/JabalpurHeroIllustration';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { SeverityBadge, VerificationBadge } from '../components/StatusBadge';
import { WeatherCard } from '../components/WeatherCard';
import { useLanguage } from '../i18n/LanguageContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { JABALPUR_CENTER, JABALPUR_EXAMPLE_LOCALITIES } from '../data/jabalpurDirectory';
import type { WaterloggingReport } from '../types/database';

const RAIN_DROPS = [
  { left: '8%', delay: '0s', duration: '2.1s' },
  { left: '19%', delay: '0.7s', duration: '2.6s' },
  { left: '31%', delay: '0.3s', duration: '2.3s' },
  { left: '44%', delay: '1.1s', duration: '2.5s' },
  { left: '58%', delay: '0.5s', duration: '2.2s' },
  { left: '72%', delay: '0.9s', duration: '2.7s' },
  { left: '85%', delay: '0.2s', duration: '2.4s' },
  { left: '93%', delay: '1.4s', duration: '2.8s' },
];

export const LandingPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [loadingStats, setLoadingStats] = useState<boolean>(isSupabaseConfigured);
  const [selectedLocality, setSelectedLocality] = useState<string>('All');
  const [mapCenter, setMapCenter] = useState<[number, number]>(JABALPUR_CENTER);

  useEffect(() => {
    if (!supabase) {
      setLoadingStats(false);
      return;
    }

    const loadReports = async () => {
      if (!supabase) return;
      const { data } = await supabase
        .from('waterlogging_reports')
        .select('*')
        .neq('status', 'rejected')
        .neq('status', 'duplicate')
        .order('created_at', { ascending: false })
        .limit(200);
      setReports((data as WaterloggingReport[]) ?? []);
      setLoadingStats(false);
    };

    void loadReports();

    const channel = supabase
      .channel('landing-live-reports')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waterlogging_reports' },
        () => {
          void loadReports();
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, []);

  const stats = useMemo(() => {
    const active = reports.filter((r) => r.status !== 'resolved').length;
    const critical = reports.filter((r) => r.status !== 'resolved' && r.severity === 'critical').length;
    const resolved = reports.filter((r) => r.status === 'resolved').length;
    const total = reports.length;
    return { active, critical, resolved, total };
  }, [reports]);

  const latestReport = reports[0] ?? null;

  const filteredCommunityReports = useMemo(() => {
    if (selectedLocality === 'All') return reports;
    return reports.filter((r) => r.locality.toLowerCase() === selectedLocality.toLowerCase());
  }, [reports, selectedLocality]);

  const featureCards = [
    {
      title: t.landing.features.liveMapTitle,
      desc: t.landing.features.liveMapDesc,
      icon: MapIcon,
      to: '/map',
    },
    {
      title: t.landing.features.reportTitle,
      desc: t.landing.features.reportDesc,
      icon: Droplets,
      to: '/report',
    },
    {
      title: t.landing.features.helpTitle,
      desc: t.landing.features.helpDesc,
      icon: LifeBuoy,
      to: '/live-help',
    },
    {
      title: t.landing.features.neighbourhoodTitle,
      desc: t.landing.features.neighbourhoodDesc,
      icon: Compass,
      to: '/neighbourhood',
    },
    {
      title: t.landing.features.routeTitle,
      desc: t.landing.features.routeDesc,
      icon: Route,
      to: '/routes',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden hero-topo-bg text-white">
        {/* Subtle animated rainfall */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {RAIN_DROPS.map((drop, i) => (
            <span
              key={i}
              className="absolute top-0 w-[1.5px] h-10 bg-gradient-to-b from-transparent via-[#35C6D9]/45 to-transparent animate-rain"
              style={{
                left: drop.left,
                animationDelay: drop.delay,
                animationDuration: drop.duration,
              }}
            />
          ))}
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#35C6D9]/35 bg-[#123B69]/70 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.16em] text-[#35C6D9]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{t.brand.madeFor}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.1] text-white">
                {t.hero.heading}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                {t.hero.subtext}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#35C6D9] hover:text-[#0B1730] px-6 py-3.5 text-sm font-bold text-white shadow-elevated transition"
                >
                  <MapIcon className="w-4 h-4" />
                  <span>{t.hero.exploreMap}</span>
                </Link>
                <Link
                  to="/report"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition"
                >
                  <Droplets className="w-4 h-4 text-[#35C6D9]" />
                  <span>{t.hero.reportIssue}</span>
                </Link>
              </div>

              {/* Authentic Live-Status Panel */}
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md p-4 sm:p-5 max-w-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Radio className="w-4 h-4 text-[#35C6D9]" />
                    <span>{t.hero.liveStatusTitle}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isSupabaseConfigured
                        ? 'bg-[#20A779]/20 text-[#35C6D9] border border-[#35C6D9]/30'
                        : 'bg-[#E7B93E]/20 text-[#E7B93E] border border-[#E7B93E]/30'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSupabaseConfigured ? 'bg-[#20A779]' : 'bg-[#E7B93E]'
                      }`}
                    />
                    {isSupabaseConfigured ? t.hero.liveDbConnected : t.hero.awaitingConfig}
                  </span>
                </div>

                {loadingStats ? (
                  <div className="h-12 rounded-xl bg-white/10 animate-pulse" />
                ) : latestReport ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#0B1730]/75 border border-white/10 p-3.5">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#35C6D9] font-semibold">
                        {t.hero.recentIncident} • {latestReport.report_code}
                      </div>
                      <div className="text-sm font-semibold text-white mt-0.5">
                        {latestReport.locality}
                        {latestReport.ward_number ? ` (Ward ${latestReport.ward_number})` : ''}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                        {latestReport.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <SeverityBadge severity={latestReport.severity} />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {t.hero.noReportsYet}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <JabalpurHeroIllustration />
              <WeatherCard />
            </div>
          </div>
        </div>
      </section>

      {/* CITY STATISTICS SECTION */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: t.stats.activeReports,
              value: stats.active,
              icon: Activity,
              accent: 'text-[#2878F0] bg-[#2878F0]/10',
            },
            {
              label: t.stats.criticalIncidents,
              value: stats.critical,
              icon: AlertOctagon,
              accent: 'text-[#E5484D] bg-[#E5484D]/10',
            },
            {
              label: t.stats.resolvedReports,
              value: stats.resolved,
              icon: CheckCircle2,
              accent: 'text-[#20A779] bg-[#20A779]/10',
            },
            {
              label: t.stats.totalReports,
              value: stats.total,
              icon: Droplets,
              accent: 'text-[#123B69] bg-[#123B69]/10',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#64748B]">{item.label}</span>
                  <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${item.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-[#0B1730]">
                  {loadingStats ? '—' : item.value}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-center text-xs text-[#64748B] mt-3">{t.stats.emptyHint}</p>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1730]">
            {t.landing.featuresHeading}
          </h2>
          <p className="text-base text-[#64748B] mt-3">{t.landing.featuresSubheading}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className="group rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="h-11 w-11 rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] text-[#2878F0] group-hover:bg-[#2878F0] group-hover:text-white flex items-center justify-center transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#182438] mt-4">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#64748B] mt-2 leading-relaxed">{card.desc}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#2878F0]">
                  <span>{language === 'hi' ? 'खोलें' : 'Open Feature'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-white border-y border-[#E8EDF4] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1730]">
              {t.landing.howHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {t.landing.howSteps.map((step, idx) => (
              <div
                key={step.title}
                className="relative rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-6"
              >
                <div className="h-9 w-9 rounded-full bg-[#0B1730] text-[#35C6D9] font-display font-bold text-sm flex items-center justify-center mb-4">
                  0{idx + 1}
                </div>
                <h3 className="font-display text-base font-bold text-[#182438]">{step.title}</h3>
                <p className="text-sm text-[#64748B] mt-2 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE HELP SHOWCASE (CLEARLY LABELED DEMONSTRATION DATA) */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#2878F0]/10 px-3 py-1 text-xs font-bold text-[#2878F0]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.nav.liveHelp}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1730]">
              {t.landing.showcaseHeading}
            </h2>
            <p className="text-base text-[#64748B] leading-relaxed">
              {t.landing.showcaseSubheading}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/live-help"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1730] hover:bg-[#123B69] px-5 py-3 text-sm font-semibold text-white transition"
              >
                <LifeBuoy className="w-4 h-4 text-[#35C6D9]" />
                <span>{t.liveHelp.title}</span>
              </Link>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8EDF4] bg-white hover:border-[#E5484D] px-5 py-3 text-sm font-semibold text-[#182438] transition"
              >
                <span>{t.nav.emergencyContacts}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-sm rounded-[2rem] bg-[#0B1730] p-3 shadow-elevated border border-[#123B69]">
              <div className="rounded-[1.6rem] bg-white p-5 space-y-4">
                <div className="rounded-xl bg-[#E7B93E]/20 border border-[#E7B93E]/50 px-3 py-1.5 text-[11px] font-bold text-[#7A5B00] text-center">
                  {t.landing.demoBadge}
                </div>
                <div className="flex items-center justify-between border-b border-[#E8EDF4] pb-3">
                  <div>
                    <div className="text-xs font-bold text-[#2878F0]">{t.landing.demoRequestCode}</div>
                    <div className="text-sm font-bold text-[#182438]">{t.landing.demoLocation}</div>
                  </div>
                  <span className="rounded-full bg-[#F08A35]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#9A4704]">
                    Live UI
                  </span>
                </div>

                <div className="space-y-3">
                  {t.landing.demoSteps.map((step, i) => {
                    const done = i < 4;
                    return (
                      <div key={step} className="flex items-center gap-3">
                        <div
                          className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            done
                              ? 'bg-[#20A779] text-white'
                              : 'bg-[#F4F7FB] border border-[#CBD5E1] text-[#64748B]'
                          }`}
                        >
                          {done ? '✓' : i + 1}
                        </div>
                        <span
                          className={`text-sm font-medium ${
                            done ? 'text-[#182438]' : 'text-[#64748B]'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMMUNITY NEIGHBOURHOOD EXPLORER */}
      <section className="bg-white border-y border-[#E8EDF4] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-[#0B1730]">
              {t.landing.communityHeading}
            </h2>
            <p className="text-base text-[#64748B] mt-2">{t.landing.communitySubheading}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedLocality('All');
                setMapCenter(JABALPUR_CENTER);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                selectedLocality === 'All'
                  ? 'bg-[#0B1730] text-white border-[#0B1730]'
                  : 'bg-[#F4F7FB] text-[#182438] border-[#E8EDF4] hover:border-[#2878F0]'
              }`}
            >
              {t.common.all} ({reports.length})
            </button>

            {JABALPUR_EXAMPLE_LOCALITIES.slice(0, 10).map((loc) => {
              const count = reports.filter(
                (r) => r.locality.toLowerCase() === loc.name_en.toLowerCase()
              ).length;
              const active = selectedLocality === loc.name_en;
              return (
                <button
                  key={loc.name_en}
                  type="button"
                  onClick={() => {
                    setSelectedLocality(loc.name_en);
                    setMapCenter([loc.latitude, loc.longitude]);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                    active
                      ? 'bg-[#2878F0] text-white border-[#2878F0]'
                      : 'bg-[#F4F7FB] text-[#182438] border-[#E8EDF4] hover:border-[#2878F0]'
                  }`}
                >
                  {language === 'hi' ? loc.name_hi : loc.name_en} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <WaterloggingMap
                reports={filteredCommunityReports}
                center={mapCenter}
                heightClass="h-[380px]"
              />
            </div>
            <div className="lg:col-span-4 rounded-2xl bg-[#F4F7FB] border border-[#E8EDF4] p-5 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-[#182438]">
                  {selectedLocality === 'All'
                    ? language === 'hi'
                      ? 'संपूर्ण जबलपुर क्षेत्र'
                      : 'All Jabalpur Localities'
                    : selectedLocality}
                </h3>
                <p className="text-xs text-[#64748B] mt-1">
                  {language === 'hi'
                    ? 'केवल डेटाबेस में दर्ज वास्तविक रिपोर्ट प्रदर्शित की जाती हैं।'
                    : 'Only actual recorded reports from the database are shown.'}
                </p>

                <div className="mt-4 space-y-2.5 max-h-60 overflow-y-auto">
                  {filteredCommunityReports.length === 0 ? (
                    <div className="rounded-xl bg-white border border-[#E8EDF4] p-4 text-xs text-[#64748B]">
                      {t.hero.noReportsYet}
                    </div>
                  ) : (
                    filteredCommunityReports.slice(0, 5).map((r) => (
                      <div key={r.id} className="rounded-xl bg-white border border-[#E8EDF4] p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#182438]">{r.locality}</span>
                          <SeverityBadge severity={r.severity} />
                        </div>
                        <p className="text-xs text-[#64748B] line-clamp-2">{r.description}</p>
                        <VerificationBadge status={r.verification_status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <Link
                to="/map"
                className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-4 py-2.5 text-sm font-semibold text-white transition"
              >
                <MapIcon className="w-4 h-4" />
                <span>{t.hero.exploreMap}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST SECTION */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#20A779]/10 px-3 py-1 text-xs font-bold text-[#126B4D] mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>{t.brand.tagline}</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1730]">
            {t.landing.trustHeading}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {t.landing.trustItems.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card"
            >
              <ShieldCheck className="w-5 h-5 text-[#2878F0] mb-3" />
              <h3 className="font-display text-sm font-bold text-[#182438]">{item.title}</h3>
              <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
};
