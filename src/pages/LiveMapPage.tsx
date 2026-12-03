import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Droplets,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  ThumbsUp,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { AppShell } from '../components/AppShell';
import { WaterloggingMap } from '../components/WaterloggingMap';
import {
  ReportStatusBadge,
  SeverityBadge,
  VerificationBadge,
} from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useLanguage } from '../i18n/LanguageContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { JABALPUR_CENTER } from '../data/jabalpurDirectory';
import type { ReportStatus, SeverityLevel, WaterloggingReport } from '../types/database';

export const LiveMapPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [selectedReport, setSelectedReport] = useState<WaterloggingReport | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [wardFilter, setWardFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [localityFilter, setLocalityFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');

  const loadReports = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('waterlogging_reports')
      .select('*')
      .neq('status', 'rejected')
      .neq('status', 'duplicate')
      .order('created_at', { ascending: false })
      .limit(400);
    if (!error && data) {
      setReports(data as WaterloggingReport[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadReports();
    if (!supabase) return;
    const ch = supabase
      .channel('live-map-reports')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waterlogging_reports' },
        () => {
          void loadReports();
        }
      )
      .subscribe();
    return () => {
      void supabase?.removeChannel(ch);
    };
  }, [loadReports]);

  const distinctLocalities = useMemo(() => {
    const set = new Set<string>();
    reports.forEach((r) => {
      if (r.locality) set.add(r.locality);
    });
    return Array.from(set).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (severityFilter !== 'all' && r.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (wardFilter.trim() && String(r.ward_number ?? '') !== wardFilter.trim()) return false;
      if (
        villageFilter.trim() &&
        !r.village_name.toLowerCase().includes(villageFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (localityFilter && r.locality !== localityFilter) return false;
      if (dateFrom) {
        const reportDay = (r.reported_at || r.created_at).slice(0, 10);
        if (reportDay < dateFrom) return false;
      }
      if (q) {
        const hay = `${r.report_code} ${r.locality} ${r.street_road} ${r.landmark} ${r.village_name} ${r.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    reports,
    searchQuery,
    severityFilter,
    statusFilter,
    wardFilter,
    villageFilter,
    localityFilter,
    dateFrom,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSeverityFilter('all');
    setStatusFilter('all');
    setWardFilter('');
    setVillageFilter('');
    setLocalityFilter('');
    setDateFrom('');
  };

  const handleConfirmAccurate = async (report: WaterloggingReport) => {
    if (!user || !supabase) {
      notify('info', t.map.loginToConfirm);
      return;
    }
    if (report.user_id === user.id) {
      notify('error', t.map.ownReportCannotVerify);
      return;
    }
    setConfirmingId(report.id);
    try {
      const { error } = await supabase.from('report_verifications').insert({
        report_id: report.id,
        user_id: user.id,
        is_still_accurate: true,
      });
      if (error) {
        if (error.code === '23505') {
          notify(
            'info',
            language === 'hi'
              ? 'आप पहले ही इस रिपोर्ट की पुष्टि कर चुके हैं।'
              : 'You have already confirmed this report.'
          );
        } else {
          throw error;
        }
      } else {
        notify(
          'success',
          language === 'hi'
            ? 'रिपोर्ट सटीकता की पुष्टि दर्ज की गई।'
            : 'Thank you! Community confirmation recorded.'
        );
        await loadReports();
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : t.common.error);
    } finally {
      setConfirmingId(null);
    }
  };

  const mapCenter: [number, number] = selectedReport
    ? [selectedReport.latitude, selectedReport.longitude]
    : JABALPUR_CENTER;

  const content = (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
            {t.map.title}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">{t.map.subtitle}</p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-4 py-2.5 text-sm font-bold text-white transition shadow-sm shrink-0"
        >
          <Droplets className="w-4 h-4" />
          <span>{t.hero.reportIssue}</span>
        </Link>
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl bg-white border border-[#E8EDF4] p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#182438]">
            <Filter className="w-3.5 h-3.5 text-[#2878F0]" />
            {t.common.filter} ({filteredReports.length})
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2878F0] hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.map.resetFilters}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.map.searchPlaceholder}
              className="w-full rounded-xl border border-[#E8EDF4] bg-[#F4F7FB] pl-9 pr-3 py-2 text-xs focus:bg-white focus:border-[#2878F0] focus:outline-none"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | SeverityLevel)}
            className="rounded-xl border border-[#E8EDF4] bg-white px-3 py-2 text-xs font-medium text-[#182438] focus:border-[#2878F0] focus:outline-none"
          >
            <option value="all">{t.map.allSeverities}</option>
            <option value="critical">{t.severity.critical}</option>
            <option value="heavy">{t.severity.heavy}</option>
            <option value="moderate">{t.severity.moderate}</option>
            <option value="minor">{t.severity.minor}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
            className="rounded-xl border border-[#E8EDF4] bg-white px-3 py-2 text-xs font-medium text-[#182438] focus:border-[#2878F0] focus:outline-none"
          >
            <option value="all">{t.map.allStatuses}</option>
            <option value="submitted">{t.reportStatus.submitted}</option>
            <option value="under_review">{t.reportStatus.under_review}</option>
            <option value="verified">{t.reportStatus.verified}</option>
            <option value="in_progress">{t.reportStatus.in_progress}</option>
            <option value="resolved">{t.reportStatus.resolved}</option>
          </select>

          <select
            value={localityFilter}
            onChange={(e) => setLocalityFilter(e.target.value)}
            className="rounded-xl border border-[#E8EDF4] bg-white px-3 py-2 text-xs font-medium text-[#182438] focus:border-[#2878F0] focus:outline-none"
          >
            <option value="">{t.map.allLocalities}</option>
            {distinctLocalities.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value.replace(/\D/g, ''))}
              placeholder={t.map.wardFilter}
              className="rounded-xl border border-[#E8EDF4] px-2.5 py-2 text-xs focus:border-[#2878F0] focus:outline-none"
            />
            <input
              type="text"
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              placeholder={t.map.villageFilter}
              className="rounded-xl border border-[#E8EDF4] px-2.5 py-2 text-xs focus:border-[#2878F0] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#64748B]">
            <span className="text-[#182438]">{t.map.legend}:</span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E5484D]" /> {t.severity.critical}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F08A35]" /> {t.severity.heavy}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E7B93E]" /> {t.severity.moderate}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#35C6D9]" /> {t.severity.minor}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#20A779]" /> {t.reportStatus.resolved}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
            <span className="text-[#64748B]">{t.map.dateFrom}:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-[#E8EDF4] px-2 py-1 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Map + Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <WaterloggingMap
            reports={filteredReports}
            center={mapCenter}
            heightClass="h-[480px] sm:h-[540px]"
            loading={loading}
            onSelectReport={(r) => setSelectedReport(r)}
            selectedPin={
              profile?.ward_number
                ? undefined
                : undefined
            }
          />
        </div>

        <div className="lg:col-span-4 space-y-4">
          {selectedReport ? (
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-5 shadow-card space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#2878F0]">{selectedReport.report_code}</span>
                  <h2 className="font-display text-lg font-bold text-[#182438]">
                    {selectedReport.locality}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {selectedReport.location_type === 'urban'
                      ? selectedReport.ward_number
                        ? `JMC Ward ${selectedReport.ward_number}`
                        : t.auth.urban
                      : selectedReport.village_name || t.auth.rural}
                    {selectedReport.street_road ? ` • ${selectedReport.street_road}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#182438]"
                >
                  {t.common.close}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <SeverityBadge severity={selectedReport.severity} />
                <ReportStatusBadge status={selectedReport.status} />
                <VerificationBadge status={selectedReport.verification_status} />
              </div>

              {selectedReport.photo_url && (
                <img
                  src={selectedReport.photo_url}
                  alt={selectedReport.locality}
                  className="w-full h-44 object-cover rounded-xl border border-[#E8EDF4]"
                />
              )}

              <p className="text-sm text-[#182438] leading-relaxed">{selectedReport.description}</p>

              <div className="rounded-xl bg-[#F4F7FB] p-3 text-xs text-[#64748B] space-y-1">
                <div>
                  <strong className="text-[#182438]">{t.map.confirmedCount}:</strong>{' '}
                  {selectedReport.confirmations_count}
                </div>
                <div>
                  <strong className="text-[#182438]">{t.reportForm.dateTime}:</strong>{' '}
                  {new Date(selectedReport.reported_at || selectedReport.created_at).toLocaleString()}
                </div>
                {selectedReport.landmark && (
                  <div>
                    <strong className="text-[#182438]">{t.reportForm.landmark}:</strong>{' '}
                    {selectedReport.landmark}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={
                  confirmingId === selectedReport.id ||
                  selectedReport.user_id === user?.id ||
                  selectedReport.status === 'resolved'
                }
                onClick={() => void handleConfirmAccurate(selectedReport)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#2878F0] bg-[#2878F0]/10 hover:bg-[#2878F0] hover:text-white text-[#123B69] font-bold py-2.5 px-4 text-xs transition disabled:opacity-50"
              >
                <ThumbsUp className="w-4 h-4" />
                <span>
                  {selectedReport.user_id === user?.id
                    ? t.map.ownReportCannotVerify
                    : t.map.confirmAccurate}
                </span>
              </button>
            </div>
          ) : filteredReports.length === 0 && !loading ? (
            <EmptyState
              icon={<MapPin className="w-6 h-6" />}
              title={t.map.emptyMap}
              description={t.stats.emptyHint}
              action={
                <Link
                  to="/report"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2878F0] px-4 py-2 text-xs font-bold text-white"
                >
                  {t.hero.reportIssue}
                </Link>
              }
            />
          ) : (
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-4 shadow-card space-y-3 max-h-[540px] overflow-y-auto">
              <div className="text-xs font-bold text-[#182438] uppercase tracking-wider">
                {language === 'hi' ? 'चयनित घटनाएं' : 'Recorded Incidents'} ({filteredReports.length})
              </div>
              {filteredReports.slice(0, 25).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedReport(r)}
                  className="w-full text-left rounded-xl border border-[#E8EDF4] hover:border-[#2878F0] p-3 transition space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#182438]">{r.locality}</span>
                    <SeverityBadge severity={r.severity} />
                  </div>
                  <p className="text-xs text-[#64748B] line-clamp-2">{r.description}</p>
                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>{r.report_code}</span>
                    <span className="inline-flex items-center gap-1 text-[#20A779] font-semibold">
                      <CheckCircle2 className="w-3 h-3" /> {r.confirmations_count}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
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
