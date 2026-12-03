import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { HelpStatus, ReportStatus, SeverityLevel, VerificationStatus } from '../types/database';

export const SEVERITY_COLORS: Record<SeverityLevel, { hex: string; bg: string; text: string }> = {
  minor: { hex: '#35C6D9', bg: 'bg-[#35C6D9]/15', text: 'text-[#123B69]' },
  moderate: { hex: '#E7B93E', bg: 'bg-[#E7B93E]/20', text: 'text-[#7A5B00]' },
  heavy: { hex: '#F08A35', bg: 'bg-[#F08A35]/15', text: 'text-[#9A4704]' },
  critical: { hex: '#E5484D', bg: 'bg-[#E5484D]/15', text: 'text-[#9E1C20]' },
};

export const SeverityBadge: React.FC<{ severity: SeverityLevel }> = ({ severity }) => {
  const { t } = useLanguage();
  const cfg = SEVERITY_COLORS[severity] ?? SEVERITY_COLORS.moderate;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.hex }} />
      {t.severity[severity]}
    </span>
  );
};

export const ReportStatusBadge: React.FC<{ status: ReportStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const map: Record<ReportStatus, string> = {
    submitted: 'bg-slate-100 text-slate-700',
    under_review: 'bg-[#E7B93E]/20 text-[#7A5B00]',
    verified: 'bg-[#2878F0]/15 text-[#123B69]',
    in_progress: 'bg-[#F08A35]/15 text-[#9A4704]',
    resolved: 'bg-[#20A779]/15 text-[#126B4D]',
    rejected: 'bg-[#E5484D]/15 text-[#9E1C20]',
    duplicate: 'bg-slate-200 text-slate-700',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status] || map.submitted}`}>
      {t.reportStatus[status]}
    </span>
  );
};

export const VerificationBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const map: Record<VerificationStatus, string> = {
    community_reported: 'bg-[#F4F7FB] border border-[#E8EDF4] text-[#64748B]',
    officially_verified: 'bg-[#20A779]/15 border border-[#20A779]/30 text-[#126B4D]',
    rejected: 'bg-[#E5484D]/15 border border-[#E5484D]/30 text-[#9E1C20]',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${map[status]}`}>
      {t.verification[status]}
    </span>
  );
};

export const HelpStatusBadge: React.FC<{ status: HelpStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const map: Record<HelpStatus, string> = {
    submitted: 'bg-slate-100 text-slate-700',
    received: 'bg-[#35C6D9]/20 text-[#123B69]',
    under_verification: 'bg-[#E7B93E]/20 text-[#7A5B00]',
    forwarded: 'bg-[#2878F0]/15 text-[#123B69]',
    assigned: 'bg-[#2878F0]/20 text-[#123B69]',
    dispatched: 'bg-[#F08A35]/20 text-[#9A4704]',
    in_progress: 'bg-[#F08A35]/20 text-[#9A4704]',
    resolved: 'bg-[#20A779]/15 text-[#126B4D]',
    cancelled: 'bg-slate-200 text-slate-600',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status]}`}>
      {t.helpTimeline[status]}
    </span>
  );
};
