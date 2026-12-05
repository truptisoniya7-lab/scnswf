import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  onClick?: () => void;
  isActive?: boolean;
  accentColor?: 'emerald' | 'amber' | 'rose' | 'neutral';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  onClick,
  isActive = false,
  accentColor = 'neutral',
}) => {
  const iconTone =
    accentColor === 'amber'
      ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
      : accentColor === 'rose'
      ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
      : accentColor === 'emerald'
      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
      : 'bg-zinc-800/80 border-zinc-700/70 text-zinc-300';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`relative w-full text-left overflow-hidden rounded-xl bg-[#131720] p-5 transition-all duration-150 border ${
        isActive
          ? 'border-emerald-500/70 ring-1 ring-emerald-500/30 bg-[#181D27]'
          : 'border-zinc-800/90 hover:border-zinc-700'
      } ${onClick ? 'cursor-pointer hover:bg-[#181D27]' : ''}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          {title}
        </span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${iconTone}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-white font-heading">
          {value}
        </span>
        {trend && (
          <span
            className={`text-xs font-semibold ${
              trend.isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {trend.isPositive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1 text-xs text-zinc-400 line-clamp-1">{subtitle}</p>
      )}
    </Tag>
  );
};
