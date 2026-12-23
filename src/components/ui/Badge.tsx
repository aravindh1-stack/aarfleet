import React from 'react';
import { cn } from './cn';

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  icon?: React.ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral:
    'bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700',
  primary:
    'bg-primary-50 text-primary-800 border-primary-200 dark:bg-primary-950/60 dark:text-primary-300 dark:border-primary-800/70',
  success:
    'bg-success-soft text-success-text border-success-border dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  warning:
    'bg-warning-soft text-warning-text border-warning-border dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  error:
    'bg-error-soft text-error-text border-error-border dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70',
  info:
    'bg-info-soft text-info-text border-info-border dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
};

const dotClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-neutral-500 dark:bg-neutral-400',
  primary: 'bg-primary-600 dark:bg-primary-400',
  success: 'bg-success dark:bg-emerald-400',
  warning: 'bg-warning dark:bg-amber-400',
  error: 'bg-error dark:bg-red-400',
  info: 'bg-info dark:bg-sky-400',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-xs gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
};

/**
 * Shared status-to-variant lookup aligned with AarFleet domain statuses.
 * Reuse this map across tables, cards, and detail panels for consistent colours.
 */
export const STATUS_BADGE_MAP: Record<string, BadgeVariant> = {
  // Success / completed / active
  'on time': 'success',
  delivered: 'success',
  active: 'success',
  approved: 'success',
  paid: 'success',
  settled: 'success',
  converted: 'success',
  completed: 'success',
  present: 'success',

  // Info / in-progress
  dispatched: 'info',
  'en route': 'info',
  accepted: 'info',
  reached: 'info',
  loading: 'info',
  'loading at dock 3': 'info',
  contacted: 'info',
  new: 'info',
  partial: 'info',

  // Warning / pending / attention
  'toll delay': 'warning',
  expiring: 'warning',
  pending: 'warning',
  pending_review: 'warning',
  quoted: 'warning',
  info_requested: 'warning',
  half_day: 'warning',

  // Error / blocked / overdue
  breakdown: 'error',
  grounded: 'error',
  blocked: 'error',
  rejected: 'error',
  overdue: 'error',
  unpaid: 'error',
  suspended: 'error',
  absent: 'error',
};

export function getStatusBadgeVariant(status: string): BadgeVariant {
  const normalized = status.trim().toLowerCase();
  return STATUS_BADGE_MAP[normalized] ?? 'neutral';
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  dot = false,
  icon,
  className,
  children,
  ...props
}) => (
  <span
    className={cn(
      'inline-flex items-center whitespace-nowrap rounded-full border font-semibold font-sans leading-none',
      variantClasses[variant],
      sizeClasses[size],
      className
    )}
    {...props}
  >
    {dot && (
      <span
        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotClasses[variant])}
        aria-hidden="true"
      />
    )}
    {icon && <span className="inline-flex shrink-0">{icon}</span>}
    <span>{children}</span>
  </span>
);
