import React from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="min-w-0">
      <div className="flex items-center gap-2.5">
        {icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D8C3A5]/35 bg-[#122526] text-[#D8C3A5]">
            {icon}
          </span>
        )}
        <h2
          className="text-xl sm:text-2xl font-semibold text-[#E9DDCA] tracking-tight truncate"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="text-xs text-[#8EA39D] mt-1">{subtitle}</p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
        {actions}
      </div>
    )}
  </div>
);

interface AdminErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export const AdminErrorBanner: React.FC<AdminErrorBannerProps> = ({ message, onRetry }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#D97870]/35 bg-[#D97870]/10 px-4 py-3 text-xs text-[#CFCAC0]">
    <div className="flex items-center gap-2.5">
      <AlertCircle className="h-4 w-4 text-[#D97870] shrink-0" />
      <span>{message}</span>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97870]/40 bg-[#172D2C] px-3 py-1.5 font-semibold text-[#CFCAC0] hover:border-[#D8C3A5]/60 transition-colors cursor-pointer self-start sm:self-auto"
      >
        <RefreshCw className="h-3.5 w-3.5 text-[#E9DDCA]" /> Retry
      </button>
    )}
  </div>
);

interface AdminToastProps {
  message: string | null;
  type?: 'success' | 'warning' | 'error';
  onDismiss: () => void;
}

export const AdminToast: React.FC<AdminToastProps> = ({
  message,
  type = 'success',
  onDismiss,
}) => {
  if (!message) return null;

  const tone =
    type === 'error'
      ? 'border-[#D97870]/45 text-[#D97870]'
      : type === 'warning'
        ? 'border-[#E9DDCA]/45 text-[#E9DDCA]'
        : 'border-[#36BFA0]/35 text-[#36BFA0]';

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border bg-[#122526] px-4 py-3 text-xs shadow-2xl ${tone}`}
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <span className="font-medium text-[#CFCAC0]">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded p-0.5 text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
