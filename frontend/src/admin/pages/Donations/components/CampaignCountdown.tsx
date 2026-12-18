import React, { useEffect, useState } from 'react';

interface CampaignCountdownProps {
  endDate?: string | null;
  status?: 'active' | 'paused' | 'completed';
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

function computeTimeParts(endDate?: string | null): TimeParts {
  if (!endDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  const diff = new Date(endDate).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isExpired: false };
}

export const CampaignCountdown: React.FC<CampaignCountdownProps> = ({
  endDate,
  status = 'active',
}) => {
  const [time, setTime] = useState<TimeParts>(() => computeTimeParts(endDate));

  useEffect(() => {
    setTime(computeTimeParts(endDate));
    if (status !== 'active') return;
    const timer = setInterval(() => {
      setTime(computeTimeParts(endDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [endDate, status]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const units = [
    { label: 'DAYS', value: pad(time.days), accent: false },
    { label: 'HRS', value: pad(time.hours), accent: false },
    { label: 'MIN', value: pad(time.minutes), accent: false },
    { label: 'SEC', value: pad(time.seconds), accent: true },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8EA39D]">
          Campaign Ends In
        </h3>
        {status === 'paused' ? (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E9DDCA]">
            Paused
          </span>
        ) : status === 'completed' || time.isExpired ? (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D8C3A5]">
            Ended
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {units.map((u) => (
          <div
            key={u.label}
            className={`flex flex-col items-center justify-center rounded-lg border py-3 px-1 ${
              u.accent
                ? 'border-[#D8C3A5]/35 bg-[#172D2C]'
                : 'border-[#263D38] bg-[#091719]'
            }`}
          >
            <span
              className={`text-xl font-bold tabular-nums leading-none ${
                u.accent ? 'text-[#E9DDCA]' : 'text-[#E9DDCA]'
              }`}
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {u.value}
            </span>
            <span className="mt-1.5 text-[9px] font-medium uppercase tracking-widest text-[#8EA39D]">
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
