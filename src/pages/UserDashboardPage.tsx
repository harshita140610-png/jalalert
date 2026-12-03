import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  Compass,
  Droplets,
  LifeBuoy,
  Map as MapIcon,
  PhoneCall,
  Route,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { WaterloggingMap } from '../components/WaterloggingMap';
import { WeatherCard } from '../components/WeatherCard';
import { HelpStatusBadge, ReportStatusBadge, SeverityBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { supabase } from '../lib/supabase';
import type { AppNotification, HelpRequest, WaterloggingReport } from '../types/database';

export const UserDashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();

  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [myHelpRequests, setMyHelpRequests] = useState<HelpRequest[]>([]);
  const [alerts, setAlerts] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      if (!supabase) return;
      const [rptRes, helpRes, notifRes] = await Promise.all([
        supabase
          .from('waterlogging_reports')
          .select('*')
          .neq('status', 'rejected')
          .neq('status', 'duplicate')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('help_requests')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);
      setReports((rptRes.data as WaterloggingReport[]) ?? []);
      setMyHelpRequests((helpRes.data as HelpRequest[]) ?? []);
      setAlerts((notifRes.data as AppNotification[]) ?? []);
      setLoading(false);
    };

    void load();
  }, [user]);

  const activeReportsCount = reports.filter((r) => r.status !== 'resolved').length;
  const activeHelpCount = myHelpRequests.filter(
    (h) => h.status !== 'resolved' && h.status !== 'cancelled'
  ).length;

  const neighbourhoodLabel = profile
    ? profile.location_type === 'urban'
      ? `${profile.locality || 'Jabalpur'}${profile.ward_number ? ` (Ward ${profile.ward_number})` : ''}`
      : `${profile.village_name || profile.locality || 'Jabalpur Rural'}${profile.block_name ? ` • ${profile.block_name}` : ''}`
    : 'Jabalpur';

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-3xl bg-[#0B1730] text-white p-6 sm:p-8 shadow-elevated flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#123B69] border border-[#35C6D9]/30 px-3 py-1 text-xs font-semibold text-[#35C6D9]">
              <Compass className="w-3.5 h-3.5" />
              <span>{neighbourhoodLabel}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {language === 'hi'
                ? `नमस्ते, ${profile?.full_name || 'नागरिक'}`
                : `Welcome, ${profile?.full_name || 'Resident'}`}
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">{t.brand.tagline}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/report"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#35C6D9] hover:text-[#0B1730] px-4 py-2.5 text-sm font-bold text-white transition"
            >
              <Droplets className="w-4 h-4" />
              <span>{t.nav.reportWaterlogging}</span>
            </Link>
            <Link
              to="/live-help"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-sm font-bold text-white transition"
            >
              <LifeBuoy className="w-4 h-4 text-[#35C6D9]" />
              <span>{t.nav.liveHelp}</span>
            </Link>
          </div>
        </div>

        {/* Summary Metrics & Weather */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">{t.stats.activeReports}</span>
              <Activity className="w-5 h-5 text-[#2878F0]" />
            </div>
            <div className="font-display text-3xl font-bold text-[#0B1730] mt-3">
              {loading ? '—' : activeReportsCount}
            </div>
            <Link to="/map" className="text-xs font-semibold text-[#2878F0] hover:underline mt-3">
              {t.nav.liveMap} →
            </Link>
          </div>

          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">{t.liveHelp.myRequests}</span>
              <LifeBuoy className="w-5 h-5 text-[#F08A35]" />
            </div>
            <div className="font-display text-3xl font-bold text-[#0B1730] mt-3">
              {loading ? '—' : activeHelpCount}
            </div>
            <Link to="/live-help" className="text-xs font-semibold text-[#2878F0] hover:underline mt-3">
              {t.nav.liveHelp} →
            </Link>
          </div>

          <WeatherCard />
        </div>

        {/* Quick Navigation Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/map', label: t.nav.liveMap, icon: MapIcon },
            { to: '/routes', label: t.nav.safeRoutes, icon: Route },
            { to: '/neighbourhood', label: t.nav.myNeighbourhood, icon: Compass },
            { to: '/emergency', label: t.nav.emergencyContacts, icon: PhoneCall },
          ].map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.to}
                to={q.to}
                className="rounded-2xl bg-white border border-[#E8EDF4] hover:border-[#2878F0] p-4 shadow-card flex items-center gap-3 transition"
              >
                <div className="h-9 w-9 rounded-xl bg-[#F4F7FB] text-[#2878F0] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-[#182438]">{q.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Map Preview + Locality Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#182438]">{t.nav.liveMap}</h2>
              <Link to="/map" className="text-xs font-bold text-[#2878F0] hover:underline">
                {t.hero.exploreMap} →
              </Link>
            </div>
            <WaterloggingMap reports={reports} heightClass="h-[320px]" loading={loading} />
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#182438] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#2878F0]" />
                <span>{t.neighbourhood.announcements}</span>
              </h2>
            </div>

            {alerts.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">{t.common.empty}</p>
            ) : (
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
                {alerts.map((n) => (
                  <div key={n.id} className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-3 text-xs">
                    <div className="font-bold text-[#182438]">
                      {language === 'hi' && n.title_hi ? n.title_hi : n.title_en}
                    </div>
                    <p className="text-[#64748B] mt-0.5">
                      {language === 'hi' && n.body_hi ? n.body_hi : n.body_en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Reports + Active Help Requests */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {language === 'hi' ? 'हाल की जलभराव रिपोर्ट' : 'Recent Waterlogging Reports'}
              </h2>
              <Link to="/track-reports" className="text-xs font-bold text-[#2878F0] hover:underline">
                {t.nav.trackReports}
              </Link>
            </div>
            {reports.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">{t.hero.noReportsYet}</p>
            ) : (
              <div className="space-y-2.5">
                {reports.slice(0, 4).map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E8EDF4] p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#182438]">{r.locality}</div>
                      <div className="text-[11px] text-[#64748B] line-clamp-1">{r.description}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <SeverityBadge severity={r.severity} />
                      <ReportStatusBadge status={r.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#182438]">{t.liveHelp.myRequests}</h2>
              <Link to="/live-help" className="text-xs font-bold text-[#2878F0] hover:underline">
                {t.nav.liveHelp}
              </Link>
            </div>
            {myHelpRequests.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">{t.liveHelp.noRequests}</p>
            ) : (
              <div className="space-y-2.5">
                {myHelpRequests.slice(0, 4).map((h) => (
                  <Link
                    key={h.id}
                    to={`/live-help/${h.id}`}
                    className="block rounded-xl border border-[#E8EDF4] hover:border-[#2878F0] p-3 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2878F0]">{h.request_code}</span>
                      <HelpStatusBadge status={h.status} />
                    </div>
                    <div className="text-xs font-semibold text-[#182438] mt-1">
                      {t.helpCategories[h.category]} • {h.locality}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};
