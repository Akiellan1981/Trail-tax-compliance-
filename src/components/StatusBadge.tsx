import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  variant: 'success' | 'warning' | 'error' | 'neutral';
  children: React.ReactNode;
  showIcon?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant,
  children,
  showIcon = true,
}) => {
  const styles = {
    success: 'bg-secondary-container text-on-secondary-container',
    warning: 'bg-warning-container text-on-warning-container',
    error: 'bg-error-container text-on-error-container',
    neutral: 'bg-surface-container text-on-surface-variant',
  }[variant];

  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warning'
        ? AlertTriangle
        : variant === 'error'
          ? XCircle
          : null;

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums ${styles}`}
    >
      {showIcon && Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
};
