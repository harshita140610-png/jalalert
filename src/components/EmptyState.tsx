import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  icon,
}) => {
  return (
    <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white/80 p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F7FB] text-[#2878F0]">
        {icon ?? <Inbox className="w-6 h-6" />}
      </div>
      <h3 className="font-display text-base font-semibold text-[#182438]">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-[#64748B] max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
