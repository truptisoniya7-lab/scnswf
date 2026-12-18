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
  accentColor?: 'emerald' | 'amber' | 'rose' | 'neutral' | 'gold';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  onClick,
  isActive = false,
  accentColor = 'gold',
}) => {
  const iconTone =
    accentColor === 'rose'
      ? 'bg-[#D97870]/12 border-[#D97870]/30 text-[#D97870]'
      : accentColor === 'emerald'
        ? 'bg-[#36BFA0]/12 border-[#36BFA0]/28 text-[#36BFA0]'
        : accentColor === 'neutral'
          ? 'bg-[#172D2C] border-[#263D38] text-[#8EA39D]'
          : 'bg-[#172D2C] border-[#263D38] text-[#D8C3A5]';

  const valueTone =
    accentColor === 'rose'
      ? 'text-[#D97870]'
      : 'text-[#E9DDCA]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`relative w-full text-left overflow-hidden rounded-xl bg-[#122526] p-5 transition-all duration-150 border ${
        isActive
          ? 'border-[#D8C3A5]/75 ring-1 ring-[#D8C3A5]/30 bg-[#172D2C]'
          : 'border-[#263D38] hover:border-[#BDA98C]/60'
      } ${onClick ? 'cursor-pointer hover:bg-[#1B3633]' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8EA39D]">
          {title}
        </span>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2.5">
        <span
          className={`text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums ${valueTone}`}
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {value}
        </span>
        {trend && (
          <span
            className={`text-xs font-semibold ${
              trend.isPositive ? 'text-[#36BFA0]' : 'text-[#D97870]'
            }`}
          >
            {trend.isPositive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1 text-xs text-[#8EA39D] line-clamp-1">{subtitle}</p>
      )}
    </Tag>
  );
};
