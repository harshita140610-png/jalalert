import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  Droplets,
  LifeBuoy,
  MapPin,
  Radio,
  Shield,
  Users,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  HelpStatusBadge,
  ReportStatusBadge,
  SeverityBadge,
  VerificationBadge,
} from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { JABALPUR_DISTRICT_BLOCKS } from '../data/jabalpurDirectory';
import { requireSupabase, supabase } from '../lib/supabase';
import type {
  AuditLog,
  HelpRequest,
  HelpStatus,
  Locality,
  Profile,
  ReportStatus,
  Responder,
  SeverityLevel,
  UserRole,
  VerificationStatus,
  Village,
  Ward,
  WaterloggingReport,
} from '../types/database';

type AdminTab =
  | 'overview'
  | 'reports'
  | 'help'
  | 'responders'
  | 'users'
  | 'locations'
  | 'notifications'
  | 'audit';

export const AdminDashboardPage: React.FC = () => {
  const { role } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<Profile[]>([]);
  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [helpRequests, setHelpRequests] = useState<HelpRequest[]>([]);
  const [responders, setResponders] = useState<Responder[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [localities, setLocalities] = useState<Locality[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Filters
  const [reportLocalityFilter, setReportLocalityFilter] = useState('');
  const [reportSeverityFilter, setReportSeverityFilter] = useState<'all' | SeverityLevel>('all');
  const [userSearch, setUserSearch] = useState('');

  // Help assignment state
  const [assignResponderMap, setAssignResponderMap] = useState<Record<string, string>>({});
  const [assignDeptMap, setAssignDeptMap] = useState<Record<string, string>>({});

  // Broadcast alert form
  const [alertScope, setAlertScope] = useState<'all' | 'ward' | 'village'>('all');
  const [alertWard, setAlertWard] = useState('');
  const [alertVillage, setAlertVillage] = useState('');
  const [alertType, setAlertType] = useState<
    'waterlogging_alert' | 'rainfall_warning' | 'road_closure' | 'announcement'
  >('waterlogging_alert');
  const [alertTitleEn, setAlertTitleEn] = useState('');
  const [alertTitleHi, setAlertTitleHi] = useState('');
  const [alertBodyEn, setAlertBodyEn] = useState('');
  const [alertBodyHi, setAlertBodyHi] = useState('');

  // Location editor state
  const [editingWard, setEditingWard] = useState<Ward | null>(null);
  const [newLocNameEn, setNewLocNameEn] = useState('');
  const [newLocNameHi, setNewLocNameHi] = useState('');
  const [newLocPin, setNewLocPin] = useState('482001');
  const [newLocLat, setNewLocLat] = useState('23.1686');
  const [newLocLng, setNewLocLng] = useState('79.9339');

  const [newVillageNameEn, setNewVillageNameEn] = useState('');
  const [newVillageBlock, setNewVillageBlock] = useState('Jabalpur');
  const [newVillageGp, setNewVillageGp] = useState('');

  const loadAll = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [uRes, rRes, hRes, respRes, wRes, vRes, lRes, aRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('waterlogging_reports').select('*').order('created_at', { ascending: false }).limit(300),
      supabase.from('help_requests').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('responders').select('*').order('created_at', { ascending: false }),
      supabase.from('wards').select('*').order('ward_number', { ascending: true }),
      supabase.from('villages').select('*').order('village_name_en', { ascending: true }),
      supabase.from('localities').select('*').order('name_en', { ascending: true }),
      supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    setUsers((uRes.data as Profile[]) ?? []);
    setReports((rRes.data as WaterloggingReport[]) ?? []);
    setHelpRequests((hRes.data as HelpRequest[]) ?? []);
    setResponders((respRes.data as Responder[]) ?? []);
    setWards((wRes.data as Ward[]) ?? []);
    setVillages((vRes.data as Village[]) ?? []);
    setLocalities((lRes.data as Locality[]) ?? []);
    setAuditLogs((aRes.data as AuditLog[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const metrics = useMemo(() => {
    const activeReports = reports.filter(
      (r) => r.status !== 'resolved' && r.status !== 'rejected' && r.status !== 'duplicate'
    ).length;
    const critical = reports.filter(
      (r) => r.severity === 'critical' && r.status !== 'resolved' && r.status !== 'rejected'
    ).length;
    const unresolved = reports.filter(
      (r) => !['resolved', 'rejected', 'duplicate'].includes(r.status)
    ).length;
    const activeHelp = helpRequests.filter(
      (h) => h.status !== 'resolved' && h.status !== 'cancelled'
    ).length;
    const resolvedHelp = helpRequests.filter((h) => h.status === 'resolved').length;
    const availResp = responders.filter((r) => r.is_approved && r.is_available).length;

    return {
      totalUsers: users.length,
      totalReports: reports.length,
      activeReports,
      critical,
      unresolved,
      activeHelp,
      resolvedHelp,
      availResp,
    };
  }, [users, reports, helpRequests, responders]);

  // Analytics breakdowns
  const analytics = useMemo(() => {
    const bySeverity: Record<SeverityLevel, number> = {
      minor: 0,
      moderate: 0,
      heavy: 0,
      critical: 0,
    };
    const byLocality: Record<string, number> = {};
    const byWard: Record<string, number> = {};
    const byVillage: Record<string, number> = {};
    const byMonth: Record<string, number> = {};

    reports.forEach((r) => {
      bySeverity[r.severity] = (bySeverity[r.severity] || 0) + 1;
      if (r.locality) byLocality[r.locality] = (byLocality[r.locality] || 0) + 1;
      if (r.ward_number) byWard[`Ward ${r.ward_number}`] = (byWard[`Ward ${r.ward_number}`] || 0) + 1;
      if (r.village_name) byVillage[r.village_name] = (byVillage[r.village_name] || 0) + 1;
      const month = (r.created_at || '').slice(0, 7);
      if (month) byMonth[month] = (byMonth[month] || 0) + 1;
    });

    const topLocalities = Object.entries(byLocality)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const topWards = Object.entries(byWard)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const topVillages = Object.entries(byVillage)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const monthly = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0]));

    const resolvedCount = reports.filter((r) => r.status === 'resolved').length;
    const unresolvedCount = reports.length - resolvedCount;

    return {
      bySeverity,
      topLocalities,
      topWards,
      topVillages,
      monthly,
      resolvedCount,
      unresolvedCount,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = reportLocalityFilter.trim().toLowerCase();
    return reports.filter((r) => {
      if (reportSeverityFilter !== 'all' && r.severity !== reportSeverityFilter) return false;
      if (q) {
        const hay = `${r.locality} ${r.village_name} ${r.ward_number ?? ''} ${r.report_code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reports, reportLocalityFilter, reportSeverityFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.mobile.toLowerCase().includes(q) ||
        u.locality.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const handleUpdateReportStatus = async (
    reportId: string,
    status: ReportStatus,
    verification: VerificationStatus
  ) => {
    try {
      const client = requireSupabase();
      const { error } = await client.rpc('verify_or_update_report', {
        p_report_id: reportId,
        p_status: status,
        p_verification_status: verification,
        p_duplicate_of: null,
        p_note: `Updated via Admin Console (${status})`,
      });
      if (error) throw error;
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleUpdateHelpStatus = async (reqId: string, nextStatus: HelpStatus) => {
    try {
      const client = requireSupabase();
      const { error } = await client.rpc('update_help_request_status', {
        p_help_request_id: reqId,
        p_new_status: nextStatus,
        p_note: `Admin updated status to ${nextStatus}`,
        p_eta_minutes: null,
      });
      if (error) throw error;
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleAssignResponder = async (reqId: string) => {
    const responderId = assignResponderMap[reqId];
    if (!responderId) {
      notify('error', language === 'hi' ? 'कृपया रिस्पॉन्डर चुनें।' : 'Please select a responder.');
      return;
    }
    try {
      const client = requireSupabase();
      const { error } = await client.rpc('assign_responder_to_help_request', {
        p_help_request_id: reqId,
        p_responder_id: responderId,
        p_department: assignDeptMap[reqId] || 'Civic Drainage & Flood Response',
        p_note: 'Assigned via Admin Console',
      });
      if (error) throw error;
      notify('success', language === 'hi' ? 'रिस्पॉन्डर आवंटित किया गया।' : 'Responder assigned.');
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleManageUser = async (
    targetUserId: string,
    newRole: UserRole,
    suspend: boolean
  ) => {
    if (role !== 'admin') {
      notify('error', t.common.unauthorized);
      return;
    }
    try {
      const client = requireSupabase();
      const { error } = await client.rpc('admin_manage_user', {
        p_target_user_id: targetUserId,
        p_role: newRole,
        p_is_suspended: suspend,
      });
      if (error) throw error;
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleToggleResponderApproval = async (resp: Responder) => {
    try {
      const client = requireSupabase();
      const { error } = await client
        .from('responders')
        .update({ is_approved: !resp.is_approved })
        .eq('id', resp.id);
      if (error) throw error;
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleBroadcastAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitleEn.trim() || !alertBodyEn.trim()) {
      notify('error', t.common.required);
      return;
    }
    try {
      const client = requireSupabase();
      const { error } = await client.from('notifications').insert({
        target_scope: alertScope,
        target_ward: alertScope === 'ward' && alertWard ? Number(alertWard) : null,
        target_village: alertScope === 'village' && alertVillage ? alertVillage.trim() : null,
        title_en: alertTitleEn.trim(),
        title_hi: alertTitleHi.trim() || alertTitleEn.trim(),
        body_en: alertBodyEn.trim(),
        body_hi: alertBodyHi.trim() || alertBodyEn.trim(),
        type: alertType,
      });
      if (error) throw error;
      setAlertTitleEn('');
      setAlertTitleHi('');
      setAlertBodyEn('');
      setAlertBodyHi('');
      notify('success', language === 'hi' ? 'अलर्ट प्रसारित किया गया।' : 'Alert broadcast sent.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleSaveWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWard) return;
    try {
      const client = requireSupabase();
      const { error } = await client
        .from('wards')
        .update({
          ward_name_en: editingWard.ward_name_en,
          ward_name_hi: editingWard.ward_name_hi,
          zone_name: editingWard.zone_name,
          is_verified: editingWard.is_verified,
        })
        .eq('id', editingWard.id);
      if (error) throw error;
      setEditingWard(null);
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleAddLocality = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocNameEn.trim()) return;
    try {
      const client = requireSupabase();
      const { error } = await client.from('localities').insert({
        name_en: newLocNameEn.trim(),
        name_hi: newLocNameHi.trim() || newLocNameEn.trim(),
        location_type: 'urban',
        pin_code: newLocPin.trim(),
        latitude: Number(newLocLat) || 23.1686,
        longitude: Number(newLocLng) || 79.9339,
        is_verified: true,
        is_active: true,
      });
      if (error) throw error;
      setNewLocNameEn('');
      setNewLocNameHi('');
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleAddVillage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVillageNameEn.trim()) return;
    try {
      const client = requireSupabase();
      const { error } = await client.from('villages').insert({
        village_name_en: newVillageNameEn.trim(),
        village_name_hi: newVillageNameEn.trim(),
        gram_panchayat: newVillageGp.trim() || newVillageNameEn.trim(),
        block_name: newVillageBlock,
        tehsil: newVillageBlock,
        is_verified: true,
      });
      if (error) throw error;
      setNewVillageNameEn('');
      setNewVillageGp('');
      notify('success', t.profile.savedSuccess);
      await loadAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t.admin.tabs.overview, icon: BarChart3 },
    { id: 'reports', label: t.admin.tabs.reports, icon: Droplets },
    { id: 'help', label: t.admin.tabs.help, icon: LifeBuoy },
    { id: 'responders', label: t.admin.tabs.responders, icon: Radio },
    { id: 'users', label: t.admin.tabs.users, icon: Users },
    { id: 'locations', label: t.admin.tabs.locations, icon: MapPin },
    { id: 'notifications', label: t.admin.tabs.notifications, icon: Bell },
    { id: 'audit', label: t.admin.tabs.audit, icon: ClipboardList },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#0B1730] text-white p-6 shadow-elevated flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E7B93E]">
              <Shield className="w-4 h-4" />
              <span>{role.replace('_', ' ')}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">{t.admin.title}</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">{t.admin.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white"
          >
            {t.common.refresh}
          </button>
        </div>

        {/* 8 Overview Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t.admin.metrics.totalUsers, val: metrics.totalUsers, icon: Users },
            { label: t.admin.metrics.totalReports, val: metrics.totalReports, icon: Droplets },
            { label: t.admin.metrics.activeReports, val: metrics.activeReports, icon: Activity },
            { label: t.admin.metrics.criticalIncidents, val: metrics.critical, icon: AlertOctagon },
            { label: t.admin.metrics.unresolvedComplaints, val: metrics.unresolved, icon: Droplets },
            { label: t.admin.metrics.activeHelp, val: metrics.activeHelp, icon: LifeBuoy },
            { label: t.admin.metrics.resolvedHelp, val: metrics.resolvedHelp, icon: CheckCircle2 },
            { label: t.admin.metrics.availableResponders, val: metrics.availResp, icon: Radio },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="rounded-2xl bg-white border border-[#E8EDF4] p-4 shadow-card">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="font-semibold">{m.label}</span>
                  <Icon className="w-4 h-4 text-[#2878F0]" />
                </div>
                <div className="font-display text-2xl font-bold text-[#0B1730] mt-2">
                  {loading ? '—' : m.val}
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  tab === item.id
                    ? 'bg-[#2878F0] text-white shadow-sm'
                    : 'bg-white border border-[#E8EDF4] text-[#182438] hover:border-[#2878F0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {language === 'hi' ? 'गंभीरता के अनुसार रिपोर्ट' : 'Reports by Severity'}
              </h2>
              {(['critical', 'heavy', 'moderate', 'minor'] as SeverityLevel[]).map((sev) => {
                const count = analytics.bySeverity[sev] || 0;
                const pct = reports.length ? Math.round((count / reports.length) * 100) : 0;
                return (
                  <div key={sev} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <SeverityBadge severity={sev} />
                      <span>{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F4F7FB] overflow-hidden">
                      <div className="h-full bg-[#2878F0]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {language === 'hi' ? 'निराकृत बनाम लंबित' : 'Resolved vs Unresolved'}
              </h2>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-xl bg-[#20A779]/10 p-4 text-center">
                  <div className="text-xs font-semibold text-[#126B4D]">{t.reportStatus.resolved}</div>
                  <div className="font-display text-3xl font-bold text-[#126B4D] mt-1">
                    {analytics.resolvedCount}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F08A35]/10 p-4 text-center">
                  <div className="text-xs font-semibold text-[#9A4704]">
                    {t.admin.metrics.unresolvedComplaints}
                  </div>
                  <div className="font-display text-3xl font-bold text-[#9A4704] mt-1">
                    {analytics.unresolvedCount}
                  </div>
                </div>
              </div>
              <div className="pt-2 text-xs text-[#64748B]">
                <strong>Monthly Incidents:</strong>{' '}
                {analytics.monthly.length === 0
                  ? t.common.empty
                  : analytics.monthly.map(([m, c]) => `${m}: ${c}`).join(' • ')}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-2">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {language === 'hi' ? 'क्षेत्र के अनुसार रिपोर्ट' : 'Reports by Locality'}
              </h2>
              {analytics.topLocalities.length === 0 ? (
                <p className="text-xs text-[#64748B]">{t.common.empty}</p>
              ) : (
                analytics.topLocalities.map(([name, count]) => (
                  <div key={name} className="flex justify-between text-xs border-b border-[#E8EDF4] py-1.5">
                    <span className="font-semibold text-[#182438]">{name}</span>
                    <span className="font-bold text-[#2878F0]">{count}</span>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-2">
              <h2 className="font-display text-base font-bold text-[#182438]">
                {language === 'hi' ? 'वार्ड व ग्राम के अनुसार रिपोर्ट' : 'Reports by Ward & Village'}
              </h2>
              {analytics.topWards.length === 0 && analytics.topVillages.length === 0 ? (
                <p className="text-xs text-[#64748B]">{t.common.empty}</p>
              ) : (
                [...analytics.topWards, ...analytics.topVillages].map(([name, count]) => (
                  <div key={name} className="flex justify-between text-xs border-b border-[#E8EDF4] py-1.5">
                    <span className="font-semibold text-[#182438]">{name}</span>
                    <span className="font-bold text-[#123B69]">{count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: REPORT MANAGEMENT */}
        {tab === 'reports' && (
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={reportLocalityFilter}
                onChange={(e) => setReportLocalityFilter(e.target.value)}
                placeholder={t.map.searchPlaceholder}
                className="flex-1 min-w-[220px] rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
              />
              <select
                value={reportSeverityFilter}
                onChange={(e) => setReportSeverityFilter(e.target.value as 'all' | SeverityLevel)}
                className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
              >
                <option value="all">{t.map.allSeverities}</option>
                <option value="critical">{t.severity.critical}</option>
                <option value="heavy">{t.severity.heavy}</option>
                <option value="moderate">{t.severity.moderate}</option>
                <option value="minor">{t.severity.minor}</option>
              </select>
            </div>

            {filteredReports.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">{t.common.empty}</p>
            ) : (
              <div className="space-y-3">
                {filteredReports.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E8EDF4] p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#2878F0]">{r.report_code}</span>
                        <h3 className="font-display font-bold text-sm text-[#182438]">
                          {r.locality}
                          {r.ward_number ? ` (Ward ${r.ward_number})` : r.village_name ? ` (${r.village_name})` : ''}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-1">{r.description}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <SeverityBadge severity={r.severity} />
                        <ReportStatusBadge status={r.status} />
                        <VerificationBadge status={r.verification_status} />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleUpdateReportStatus(r.id, 'verified', 'officially_verified')}
                        className="rounded-lg bg-[#20A779] text-white px-3 py-1.5 text-xs font-bold"
                      >
                        {t.admin.verifyReport}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateReportStatus(r.id, 'in_progress', 'officially_verified')}
                        className="rounded-lg bg-[#F08A35] text-white px-3 py-1.5 text-xs font-bold"
                      >
                        {t.admin.markInProgress}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateReportStatus(r.id, 'resolved', r.verification_status)}
                        className="rounded-lg bg-[#123B69] text-white px-3 py-1.5 text-xs font-bold"
                      >
                        {t.admin.markResolved}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateReportStatus(r.id, 'duplicate', r.verification_status)}
                        className="rounded-lg border border-[#E8EDF4] text-[#182438] px-3 py-1.5 text-xs font-bold"
                      >
                        {t.admin.markDuplicate}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateReportStatus(r.id, 'rejected', 'rejected')}
                        className="rounded-lg border border-[#E5484D]/40 text-[#9E1C20] px-3 py-1.5 text-xs font-bold"
                      >
                        {t.admin.rejectReport}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HELP MANAGEMENT */}
        {tab === 'help' && (
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
            {helpRequests.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">{t.common.empty}</p>
            ) : (
              helpRequests.map((h) => (
                <div key={h.id} className="rounded-xl border border-[#E8EDF4] p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#2878F0]">{h.request_code}</span>
                      <h3 className="font-display font-bold text-sm text-[#182438]">
                        {t.helpCategories[h.category]} — {h.locality}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        {h.requester_name} ({h.requester_mobile}) • {h.description}
                      </p>
                    </div>
                    <HelpStatusBadge status={h.status} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 items-center pt-2 border-t border-[#E8EDF4]">
                    <select
                      value={assignResponderMap[h.id] || ''}
                      onChange={(e) =>
                        setAssignResponderMap((prev) => ({ ...prev, [h.id]: e.target.value }))
                      }
                      className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                    >
                      <option value="">{language === 'hi' ? 'रिस्पॉन्डर चुनें' : 'Select Approved Responder'}</option>
                      {responders
                        .filter((r) => r.is_approved)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.full_name} ({r.is_available ? 'Available' : 'Busy'})
                          </option>
                        ))}
                    </select>

                    <input
                      type="text"
                      value={assignDeptMap[h.id] || 'Civic Drainage & Flood Response'}
                      onChange={(e) =>
                        setAssignDeptMap((prev) => ({ ...prev, [h.id]: e.target.value }))
                      }
                      placeholder="Department"
                      className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleAssignResponder(h.id)}
                        className="rounded-xl bg-[#2878F0] text-white px-3 py-2 text-xs font-bold"
                      >
                        {t.admin.assignResponder}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateHelpStatus(h.id, 'under_verification')}
                        className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs font-bold"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateHelpStatus(h.id, 'resolved')}
                        className="rounded-xl bg-[#20A779] text-white px-3 py-2 text-xs font-bold"
                      >
                        {t.admin.markResolved}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: RESPONDER MANAGEMENT */}
        {tab === 'responders' && (
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-3">
            {responders.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">{t.common.empty}</p>
            ) : (
              responders.map((resp) => (
                <div
                  key={resp.id}
                  className="rounded-xl border border-[#E8EDF4] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-display font-bold text-sm text-[#182438]">{resp.full_name}</div>
                    <div className="text-xs text-[#64748B]">
                      {resp.department} • {resp.unit_code || 'No Unit Code'} •{' '}
                      {resp.is_available ? t.responder.available : t.responder.unavailable}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleResponderApproval(resp)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold ${
                      resp.is_approved
                        ? 'bg-[#20A779]/15 text-[#126B4D]'
                        : 'bg-[#2878F0] text-white'
                    }`}
                  >
                    {resp.is_approved ? 'Approved' : t.admin.approveResponder}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: USER MANAGEMENT */}
        {tab === 'users' && (
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full max-w-md rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
            />

            <div className="space-y-2.5">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="rounded-xl border border-[#E8EDF4] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#182438]">
                      {u.full_name || 'Unnamed User'}{' '}
                      <span className="ml-1 rounded-full bg-[#F4F7FB] border border-[#E8EDF4] px-2 py-0.5 text-[10px] uppercase">
                        {u.role}
                      </span>
                      {u.is_suspended && (
                        <span className="ml-1 rounded-full bg-[#E5484D]/15 text-[#9E1C20] px-2 py-0.5 text-[10px] font-bold">
                          SUSPENDED
                        </span>
                      )}
                    </div>
                    <div className="text-[#64748B] mt-0.5">
                      {u.email} • {u.mobile} • {u.locality}
                    </div>
                  </div>

                  {role === 'admin' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void handleManageUser(u.id, e.target.value as UserRole, u.is_suspended)
                        }
                        className="rounded-lg border border-[#E8EDF4] px-2.5 py-1.5 text-xs"
                      >
                        <option value="user">user</option>
                        <option value="responder">responder</option>
                        <option value="municipal_staff">municipal_staff</option>
                        <option value="admin">admin</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => void handleManageUser(u.id, u.role, !u.is_suspended)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                          u.is_suspended
                            ? 'bg-[#20A779] text-white'
                            : 'border border-[#E5484D]/40 text-[#9E1C20]'
                        }`}
                      >
                        {u.is_suspended ? t.admin.activateUser : t.admin.suspendUser}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: LOCATION MANAGEMENT */}
        {tab === 'locations' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
              <h2 className="font-display text-base font-bold text-[#182438]">
                Localities ({localities.length})
              </h2>
              <form onSubmit={(e) => void handleAddLocality(e)} className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={newLocNameEn}
                  onChange={(e) => setNewLocNameEn(e.target.value)}
                  placeholder="Locality (EN)"
                  className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newLocNameHi}
                  onChange={(e) => setNewLocNameHi(e.target.value)}
                  placeholder="क्षेत्र (हिन्दी)"
                  className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newLocPin}
                  onChange={(e) => setNewLocPin(e.target.value)}
                  placeholder="PIN"
                  className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                />
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={newLocLat}
                    onChange={(e) => setNewLocLat(e.target.value)}
                    placeholder="Lat"
                    className="w-1/2 rounded-xl border border-[#E8EDF4] px-2 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={newLocLng}
                    onChange={(e) => setNewLocLng(e.target.value)}
                    placeholder="Lng"
                    className="w-1/2 rounded-xl border border-[#E8EDF4] px-2 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="col-span-2 rounded-xl bg-[#2878F0] text-white py-2 text-xs font-bold"
                >
                  Add Locality
                </button>
              </form>

              <div className="max-h-60 overflow-y-auto space-y-1.5 text-xs">
                {localities.map((l) => (
                  <div key={l.id} className="flex justify-between border-b border-[#E8EDF4] py-1.5">
                    <span>
                      <strong>{l.name_en}</strong> ({l.name_hi})
                    </span>
                    <span className="text-[#64748B]">{l.pin_code}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
              <h2 className="font-display text-base font-bold text-[#182438]">
                Villages ({villages.length}) & Wards ({wards.length})
              </h2>
              <form onSubmit={(e) => void handleAddVillage(e)} className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newVillageNameEn}
                  onChange={(e) => setNewVillageNameEn(e.target.value)}
                  placeholder="Village Name"
                  className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                />
                <select
                  value={newVillageBlock}
                  onChange={(e) => setNewVillageBlock(e.target.value)}
                  className="rounded-xl border border-[#E8EDF4] px-2 py-2 text-xs"
                >
                  {JABALPUR_DISTRICT_BLOCKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newVillageGp}
                  onChange={(e) => setNewVillageGp(e.target.value)}
                  placeholder="Gram Panchayat"
                  className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="col-span-3 rounded-xl bg-[#0B1730] text-white py-2 text-xs font-bold"
                >
                  Add Village
                </button>
              </form>

              {editingWard && (
                <form onSubmit={(e) => void handleSaveWard(e)} className="rounded-xl bg-[#F4F7FB] p-3 space-y-2 text-xs">
                  <div className="font-bold">Edit Ward #{editingWard.ward_number}</div>
                  <input
                    type="text"
                    value={editingWard.ward_name_en}
                    onChange={(e) => setEditingWard({ ...editingWard, ward_name_en: e.target.value })}
                    className="w-full rounded-lg border border-[#E8EDF4] px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={editingWard.ward_name_hi}
                    onChange={(e) => setEditingWard({ ...editingWard, ward_name_hi: e.target.value })}
                    className="w-full rounded-lg border border-[#E8EDF4] px-2.5 py-1.5"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-lg bg-[#2878F0] text-white px-3 py-1.5 font-bold">
                      {t.common.save}
                    </button>
                    <button type="button" onClick={() => setEditingWard(null)} className="rounded-lg border px-3 py-1.5">
                      {t.common.cancel}
                    </button>
                  </div>
                </form>
              )}

              <div className="max-h-52 overflow-y-auto space-y-1.5 text-xs">
                {wards.slice(0, 25).map((w) => (
                  <div key={w.id} className="flex justify-between items-center border-b border-[#E8EDF4] py-1">
                    <span>
                      Ward {w.ward_number}: {w.ward_name_en}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingWard(w)}
                      className="text-[#2878F0] font-semibold hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: NOTIFICATION BROADCAST */}
        {tab === 'notifications' && (
          <form
            onSubmit={(e) => void handleBroadcastAlert(e)}
            className="max-w-2xl rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#182438]">{t.admin.sendAlert}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={alertScope}
                onChange={(e) => setAlertScope(e.target.value as 'all' | 'ward' | 'village')}
                className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
              >
                <option value="all">All Jabalpur Users</option>
                <option value="ward">Specific Ward</option>
                <option value="village">Specific Village</option>
              </select>

              <select
                value={alertType}
                onChange={(e) =>
                  setAlertType(
                    e.target.value as
                      | 'waterlogging_alert'
                      | 'rainfall_warning'
                      | 'road_closure'
                      | 'announcement'
                  )
                }
                className="rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
              >
                <option value="waterlogging_alert">Waterlogging Alert</option>
                <option value="rainfall_warning">Rainfall Warning</option>
                <option value="road_closure">Road Closure</option>
                <option value="announcement">Civic Announcement</option>
              </select>
            </div>

            {alertScope === 'ward' && (
              <input
                type="number"
                min={1}
                max={79}
                value={alertWard}
                onChange={(e) => setAlertWard(e.target.value)}
                placeholder="Ward Number (1–79)"
                className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
              />
            )}

            {alertScope === 'village' && (
              <input
                type="text"
                value={alertVillage}
                onChange={(e) => setAlertVillage(e.target.value)}
                placeholder="Village Name"
                className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
              />
            )}

            <input
              type="text"
              required
              value={alertTitleEn}
              onChange={(e) => setAlertTitleEn(e.target.value)}
              placeholder="Alert Title (English)"
              className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={alertTitleHi}
              onChange={(e) => setAlertTitleHi(e.target.value)}
              placeholder="अलर्ट शीर्षक (हिन्दी)"
              className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              value={alertBodyEn}
              onChange={(e) => setAlertBodyEn(e.target.value)}
              placeholder="Alert Message (English)"
              className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={alertBodyHi}
              onChange={(e) => setAlertBodyHi(e.target.value)}
              placeholder="अलर्ट संदेश (हिन्दी)"
              className="w-full rounded-xl border border-[#E8EDF4] px-3 py-2 text-sm"
            />

            <button
              type="submit"
              className="rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-5 py-2.5 text-sm font-bold text-white"
            >
              {t.admin.sendAlert}
            </button>
          </form>
        )}

        {/* TAB 8: AUDIT HISTORY */}
        {tab === 'audit' && (
          <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-2.5">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">{t.common.empty}</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#182438]">
                    <span>
                      {log.action} • {log.target_table} ({log.actor_role})
                    </span>
                    <span className="text-[#64748B]">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  <pre className="text-[11px] text-[#64748B] mt-1 overflow-x-auto">
                    {JSON.stringify(log.details)}
                  </pre>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
};
