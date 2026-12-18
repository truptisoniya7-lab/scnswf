import React from 'react';

interface CircularProgressRingProps {
  percentage: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
  strokeWidth?: number;
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  percentage,
  label,
  sublabel,
  color = '#D8C3A5',
  size = 64,
  strokeWidth = 5,
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center gap-2">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1B3633"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.5s ease',
                          }}
          />
        </svg>
        <span className="absolute text-xs font-bold text-[#CFCAC0] tabular-nums">
          {Math.round(clamped)}%
        </span>
      </div>
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8EA39D] leading-tight">
          {label}
        </div>
        {sublabel && <div className="text-[10px] text-[#BDA98C] mt-0.5">{sublabel}</div>}
      </div>
    </div>
  );
};
