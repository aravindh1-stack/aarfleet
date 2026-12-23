import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from './cn';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center px-6 py-10 sm:py-12 font-sans',
      className
    )}
  >
    <div
      className="mb-4 flex h-12 w-12 items-center justify-center rounded-ds bg-neutral-100 text-neutral-500 border border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700"
      aria-hidden="true"
    >
      {icon ?? <Inbox className="h-5 w-5" />}
    </div>
    <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
      {title}
    </h3>
    {description && (
      <p className="mt-1.5 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
        {description}
      </p>
    )}
    {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
  </div>
);
