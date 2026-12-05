import React from 'react';

interface StatusPillProps {
  status: string;
  size?: 'sm' | 'md';
}

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  // User statuses
  active: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/25' },
  suspended: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/25' },

  // Application statuses
  pending: { bg: 'bg-amber-500/15', text: 'text-amber-300', border: 'border-amber-500/30' },
  new: { bg: 'bg-amber-500/15', text: 'text-amber-300', border: 'border-amber-500/30' },
  under_review: { bg: 'bg-sky-500/15', text: 'text-sky-300', border: 'border-sky-500/30' },
  in_review: { bg: 'bg-sky-500/15', text: 'text-sky-300', border: 'border-sky-500/30' },
  approved: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  accepted: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  rejected: { bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/30' },

  // Donation statuses
  succeeded: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  completed: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  failed: { bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/30' },
  refunded: { bg: 'bg-purple-500/15', text: 'text-purple-300', border: 'border-purple-500/30' },

  // Content
  published: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  draft: { bg: 'bg-zinc-800/70', text: 'text-zinc-300', border: 'border-zinc-700/60' },
  cancelled: { bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/30' },

  // Roles
  superadmin: { bg: 'bg-purple-500/15', text: 'text-purple-300', border: 'border-purple-500/30' },
  staff: { bg: 'bg-cyan-500/15', text: 'text-cyan-300', border: 'border-cyan-500/30' },
  user: { bg: 'bg-zinc-800/70', text: 'text-zinc-300', border: 'border-zinc-700/60' },
};

export const StatusPill: React.FC<StatusPillProps> = ({ status, size = 'md' }) => {
  const normalized = (status || '').toLowerCase().replace(/[\s-]/g, '_');
  const style = colorMap[normalized] || {
    bg: 'bg-zinc-900/40',
    text: 'text-zinc-300',
    border: 'border-zinc-700/40',
  };

  const label = (status || 'Unknown').replace(/_/g, ' ');

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center capitalize font-medium rounded-full border ${style.bg} ${style.text} ${style.border} ${sizeClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {label}
    </span>
  );
};
