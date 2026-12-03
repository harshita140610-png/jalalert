import React from 'react';
import { Check, Clock, Radio, ShieldCheck, Truck, Wrench } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { HelpStatus, StatusHistoryEntry } from '../types/database';

const HELP_STAGES: { status: HelpStatus; icon: React.ComponentType<{ className?: string }> }[] = [
  { status: 'submitted', icon: Clock },
  { status: 'received', icon: Check },
  { status: 'under_verification', icon: ShieldCheck },
  { status: 'forwarded', icon: Radio },
  { status: 'assigned', icon: ShieldCheck },
  { status: 'dispatched', icon: Truck },
  { status: 'in_progress', icon: Wrench },
  { status: 'resolved', icon: Check },
];

export const HelpTrackingTimeline: React.FC<{
  currentStatus: HelpStatus;
  history?: StatusHistoryEntry[];
}> = ({ currentStatus, history = [] }) => {
  const { t } = useLanguage();

  if (currentStatus === 'cancelled') {
    return (
      <div className="rounded-xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-4 text-sm font-semibold text-[#9E1C20]">
        {t.helpTimeline.cancelled}
      </div>
    );
  }

  const currentIdx = HELP_STAGES.findIndex((s) => s.status === currentStatus);

  return (
    <div className="relative space-y-0">
      {HELP_STAGES.map((stage, idx) => {
        const Icon = stage.icon;
        const isDone = idx < currentIdx || currentStatus === 'resolved';
        const isCurrent = idx === currentIdx && currentStatus !== 'resolved';
        const historyMatch = history.find((h) => h.new_status === stage.status);

        return (
          <div key={stage.status} className="relative flex gap-4 pb-6 last:pb-0">
            {idx < HELP_STAGES.length - 1 && (
              <div
                className={`absolute left-[15px] top-8 bottom-0 w-0.5 transition-colors ${
                  idx < currentIdx ? 'bg-[#20A779]' : 'bg-[#E8EDF4]'
                }`}
              />
            )}

            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center">
              {isCurrent && (
                <span className="absolute inset-0 rounded-full bg-[#2878F0]/30 animate-ping" />
              )}
              <div
                className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                  isDone
                    ? 'border-[#20A779] bg-[#20A779] text-white'
                    : isCurrent
                    ? 'border-[#2878F0] bg-[#2878F0] text-white shadow-sm'
                    : 'border-[#E8EDF4] bg-white text-[#94A3B8]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-sm font-semibold ${
                    isDone || isCurrent ? 'text-[#182438]' : 'text-[#94A3B8]'
                  }`}
                >
                  {t.helpTimeline[stage.status]}
                </p>
                {historyMatch && (
                  <span className="text-[11px] font-medium text-[#64748B]">
                    {new Date(historyMatch.created_at).toLocaleString()}
                  </span>
                )}
              </div>
              {historyMatch?.note && (
                <p className="text-xs text-[#64748B] mt-0.5">{historyMatch.note}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
