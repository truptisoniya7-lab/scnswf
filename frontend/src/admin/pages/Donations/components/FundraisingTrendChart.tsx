import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Calendar } from 'lucide-react';

export interface TrendPoint {
  label: string;
  dateKey: string;
  amount: number;
  count: number;
}

interface FundraisingTrendChartProps {
  data: TrendPoint[];
  range: 'daily' | 'weekly' | 'monthly';
  onRangeChange: (range: 'daily' | 'weekly' | 'monthly') => void;
  startDate: string;
  endDate: string;
  onDateChange: (start: string, end: string) => void;
  isLoading?: boolean;
}

const formatInrCompact = (val: number) => {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${val}`;
};

export const FundraisingTrendChart: React.FC<FundraisingTrendChartProps> = ({
  data,
  range,
  onRangeChange,
  startDate,
  endDate,
  onDateChange,
  isLoading = false,
}) => {
  const periodTotal = data.reduce((sum, item) => sum + (item.amount || 0), 0);
  const periodCount = data.reduce((sum, item) => sum + (item.count || 0), 0);

  const applyPresetDays = (days: number | 'all') => {
    if (days === 'all') {
      onDateChange('', '');
      return;
    }
    const end = new Date();
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    onDateChange(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  const rangeHeading =
    range === 'daily'
      ? 'DAILY FUNDRAISING — TREND'
      : range === 'weekly'
        ? 'WEEKLY FUNDRAISING — TREND'
        : 'MONTHLY FUNDRAISING — TREND';

  return (
    <div className="space-y-3 pt-1">
      {/* Header + Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-baseline gap-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
            {rangeHeading}
          </h3>
          <span className="text-[11px] text-[#E9DDCA] font-medium tabular-nums">
            ₹{periodTotal.toLocaleString('en-IN')} ({periodCount}{' '}
            {periodCount === 1 ? 'gift' : 'gifts'})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-md border border-[#263D38] bg-[#091719] p-0.5 text-[10px]">
            {[
              { label: '14D', days: 14 as const },
              { label: '30D', days: 30 as const },
              { label: 'All', days: 'all' as const },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPresetDays(preset.days)}
                className="px-2 py-0.5 rounded text-[#8EA39D] hover:text-[#CFCAC0] transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-md border border-[#263D38] bg-[#091719] px-2 py-0.5 text-[10px] text-[#8EA39D]">
            <Calendar className="h-3 w-3 text-[#D8C3A5] shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => onDateChange(e.target.value, endDate)}
              aria-label="Analytics start date"
              className="bg-transparent text-[#CFCAC0] outline-none text-[10px] w-[96px] [color-scheme:dark]"
            />
            <span>–</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onDateChange(startDate, e.target.value)}
              aria-label="Analytics end date"
              className="bg-transparent text-[#CFCAC0] outline-none text-[10px] w-[96px] [color-scheme:dark]"
            />
          </div>

          <div className="inline-flex items-center rounded-md border border-[#263D38] bg-[#091719] p-0.5 text-[10px]">
            {(['daily', 'weekly', 'monthly'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRangeChange(r)}
                className={`px-2 py-0.5 rounded capitalize font-medium transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-[#D8C3A5] text-[#091719] font-semibold'
                    : 'text-[#8EA39D] hover:text-[#CFCAC0]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div className="rounded-xl border border-[#263D38] bg-[#0D2021]/70 px-3 pt-4 pb-2">
        {isLoading ? (
          <div className="h-44 w-full animate-pulse rounded-lg bg-[#172D2C] flex items-center justify-center text-xs text-[#8EA39D]">
            Loading fundraising trend...
          </div>
        ) : data.length === 0 ? (
          <div className="h-44 w-full flex flex-col items-center justify-center text-xs text-[#8EA39D]">
            <p className="text-[#CFCAC0] font-medium">No trend data for this range</p>
            <p className="text-[11px] mt-1">Select a broader date range or record verified donations.</p>
          </div>
        ) : (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D8C3A5" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#D8C3A5" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#263D38"
                  strokeOpacity={0.55}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8EA39D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tickFormatter={formatInrCompact}
                  tick={{ fill: '#8EA39D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  cursor={{ stroke: '#D8C3A5', strokeOpacity: 0.45, strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as TrendPoint;
                    return (
                      <div className="rounded-lg border border-[#D8C3A5]/45 bg-[#091719] px-3 py-2 shadow-xl text-xs">
                        <div className="text-[#8EA39D] text-[10px]">{pt.label}</div>
                        <div
                          className="text-sm font-bold text-[#E9DDCA] mt-0.5 tabular-nums"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          ₹{Number(pt.amount).toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-[#36BFA0] mt-0.5">
                          {pt.count} {pt.count === 1 ? 'donation' : 'donations'}
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#E9DDCA"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#goldAreaGradient)"
                  dot={(props: any) => {
                    const isLast = props.index === data.length - 1;
                    if (!isLast) return <g key={props.index} />;
                    return (
                      <circle
                        key={props.index}
                        cx={props.cx}
                        cy={props.cy}
                        r={4}
                        fill="#CFCAC0"
                        stroke="#D8C3A5"
                        strokeWidth={2}
                      />
                    );
                  }}
                  activeDot={{ r: 5, fill: '#CFCAC0', stroke: '#D8C3A5', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
