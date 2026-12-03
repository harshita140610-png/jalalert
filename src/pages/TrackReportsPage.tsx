import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Droplets, FileText, MapPin } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState } from '../components/EmptyState';
import {
  ReportStatusBadge,
  SeverityBadge,
  VerificationBadge,
} from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { supabase } from '../lib/supabase';
import type { StatusHistoryEntry, WaterloggingReport } from '../types/database';

export const TrackReportsPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [reports, setReports] = useState<WaterloggingReport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase
        .from('waterlogging_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      const list = (data as WaterloggingReport[]) ?? [];
      setReports(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
      setLoading(false);
    };

    void load();
  }, [user]);

  useEffect(() => {
    if (!supabase || !selectedId) return;
    void supabase
      .from('status_history')
      .select('*')
      .eq('entity_type', 'report')
      .eq('entity_id', selectedId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        setHistory((data as StatusHistoryEntry[]) ?? []);
      });
  }, [selectedId]);

  const selected = reports.find((r) => r.id === selectedId) ?? null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1730]">
              {t.nav.trackReports}
            </h1>
            <p className="text-sm text-[#64748B] mt-1">
              {language === 'hi'
                ? 'आपके द्वारा दर्ज सभी जलभराव रिपोर्टों की वास्तविक स्थिति देखें।'
                : 'Monitor official verification and resolution progress of your submitted waterlogging reports.'}
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2878F0] hover:bg-[#123B69] px-4 py-2.5 text-sm font-bold text-white transition"
          >
            <Droplets className="w-4 h-4" />
            <span>{t.nav.reportWaterlogging}</span>
          </Link>
        </div>

        {loading ? (
          <div className="h-48 rounded-2xl bg-white border border-[#E8EDF4] animate-pulse" />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title={t.common.empty}
            description={
              language === 'hi'
                ? 'आपने अभी तक कोई जलभराव रिपोर्ट दर्ज नहीं की है।'
                : 'You have not submitted any waterlogging reports yet.'
            }
            action={
              <Link
                to="/report"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2878F0] px-4 py-2 text-xs font-bold text-white"
              >
                {t.hero.reportIssue}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {reports.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition space-y-2 ${
                    selectedId === r.id
                      ? 'border-[#2878F0] bg-white shadow-card'
                      : 'border-[#E8EDF4] bg-white/80 hover:border-[#2878F0]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2878F0]">{r.report_code}</span>
                    <ReportStatusBadge status={r.status} />
                  </div>
                  <div className="font-display font-bold text-sm text-[#182438]">{r.locality}</div>
                  <p className="text-xs text-[#64748B] line-clamp-2">{r.description}</p>
                  <div className="flex items-center justify-between pt-1">
                    <SeverityBadge severity={r.severity} />
                    <span className="text-[11px] text-[#64748B]">
                      {new Date(r.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7">
              {selected && (
                <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 shadow-card space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8EDF4] pb-4">
                    <div>
                      <div className="text-xs font-bold text-[#2878F0]">{selected.report_code}</div>
                      <h2 className="font-display text-xl font-bold text-[#0B1730] mt-0.5">
                        {selected.locality}
                      </h2>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {selected.location_type === 'urban'
                          ? selected.ward_number
                            ? `Ward ${selected.ward_number}`
                            : 'Urban'
                          : selected.village_name}
                        {selected.street_road ? ` • ${selected.street_road}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ReportStatusBadge status={selected.status} />
                      <VerificationBadge status={selected.verification_status} />
                    </div>
                  </div>

                  {selected.photo_url && (
                    <img
                      src={selected.photo_url}
                      alt={selected.locality}
                      className="w-full h-52 object-cover rounded-xl border border-[#E8EDF4]"
                    />
                  )}

                  <p className="text-sm text-[#182438] leading-relaxed">{selected.description}</p>

                  <div>
                    <h3 className="font-display text-sm font-bold text-[#182438] mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#2878F0]" />
                      <span>{t.liveHelp.statusHistory}</span>
                    </h3>
                    {history.length === 0 ? (
                      <p className="text-xs text-[#64748B]">{t.common.empty}</p>
                    ) : (
                      <div className="space-y-3">
                        {history.map((h) => (
                          <div key={h.id} className="rounded-xl bg-[#F4F7FB] border border-[#E8EDF4] p-3 text-xs">
                            <div className="flex items-center justify-between font-semibold text-[#182438]">
                              <span className="uppercase">{h.new_status.replace('_', ' ')}</span>
                              <span className="text-[#64748B]">
                                {new Date(h.created_at).toLocaleString()}
                              </span>
                            </div>
                            {h.note && <p className="text-[#64748B] mt-1">{h.note}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to="/map"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E8EDF4] hover:border-[#2878F0] px-4 py-2 text-xs font-bold text-[#182438]"
                  >
                    <MapPin className="w-4 h-4 text-[#2878F0]" />
                    <span>{t.reportForm.viewOnMap}</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};
