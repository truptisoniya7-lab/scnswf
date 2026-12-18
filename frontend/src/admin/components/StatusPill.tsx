import React from 'react';

interface StatusPillProps {
  status: string;
  size?: 'sm' | 'md';
}

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  // User statuses
  active: { bg: 'bg-[#36BFA0]/10', text: 'text-[#36BFA0]', border: 'border-[#36BFA0]/25' },
  suspended: { bg: 'bg-[#D97870]/12', text: 'text-[#D97870]', border: 'border-[#D97870]/30' },

  // Application statuses
  pending: { bg: 'bg-[#D8C3A5]/10', text: 'text-[#D8C3A5]', border: 'border-[#D8C3A5]/28' },
  new: { bg: 'bg-[#D8C3A5]/10', text: 'text-[#D8C3A5]', border: 'border-[#D8C3A5]/28' },
  under_review: { bg: 'bg-[#BDA98C]/12', text: 'text-[#E9DDCA]', border: 'border-[#D8C3A5]/30' },
  in_review: { bg: 'bg-[#BDA98C]/12', text: 'text-[#E9DDCA]', border: 'border-[#D8C3A5]/30' },
  approved: { bg: 'bg-[#36BFA0]/10', text: 'text-[#36BFA0]', border: 'border-[#36BFA0]/25' },
  accepted: { bg: 'bg-[#36BFA0]/10', text: 'text-[#36BFA0]', border: 'border-[#36BFA0]/25' },
  rejected: { bg: 'bg-[#D97870]/12', text: 'text-[#D97870]', border: 'border-[#D97870]/30' },

  // Donation statuses
  succeeded: { bg: 'bg-[#36BFA0]/10', text: 'text-[#36BFA0]', border: 'border-[#36BFA0]/25' },
  completed: { bg: 'bg-[#36BFA0]/10', text: 'text-[#36BFA0]', border: 'border-[#36BFA0]/25' },
  failed: { bg: 'bg-[#D97870]/12', text: 'text-[#D97870]', border: 'border-[#D97870]/30' },
  refunded: { bg: 'bg-[#BDA98C]/12', text: 'text-[#D8C3A5]', border: 'border-[#BDA98C]/30' },

  // Content
  published: { bg: 'bg-[#36BFA0]/10', text: 'text-[#36BFA0]', border: 'border-[#36BFA0]/25' },
  draft: { bg: 'bg-[#172D2C]', text: 'text-[#8EA39D]', border: 'border-[#263D38]' },
  cancelled: { bg: 'bg-[#D97870]/12', text: 'text-[#D97870]', border: 'border-[#D97870]/30' },

  // Roles
  superadmin: { bg: 'bg-[#D8C3A5]/14', text: 'text-[#E9DDCA]', border: 'border-[#D8C3A5]/35' },
  staff: { bg: 'bg-[#78B8A8]/12', text: 'text-[#D8C3A5]', border: 'border-[#263D38]' },
  user: { bg: 'bg-[#172D2C]', text: 'text-[#8EA39D]', border: 'border-[#263D38]' },
};

export const StatusPill: React.FC<StatusPillProps> = ({ status, size = 'md' }) => {
  const normalized = (status || '').toLowerCase().replace(/[\s-]/g, '_');
  const style = colorMap[normalized] || {
    bg: 'bg-[#172D2C]',
    text: 'text-[#8EA39D]',
    border: 'border-[#263D38]',
  };

  const label = (status || 'Unknown').replace(/_/g, ' ');
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center capitalize font-medium rounded-full border ${style.bg} ${style.text} ${style.border} ${sizeClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-85" />
      {label}
    </span>
  );
};
