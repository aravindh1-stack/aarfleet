import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from './cn';

export type ToastVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

export interface ToastProps {
  variant?: ToastVariant;
  title: string;
  description?: string;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const variantStyles: Record<ToastVariant, string> = {
  neutral:
    'border-neutral-200 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100',
  success:
    'border-success-border bg-success-soft text-success-text dark:border-emerald-800/70 dark:bg-emerald-950/80 dark:text-emerald-200',
  warning:
    'border-warning-border bg-warning-soft text-warning-text dark:border-amber-800/70 dark:bg-amber-950/80 dark:text-amber-200',
  error:
    'border-error-border bg-error-soft text-error-text dark:border-red-800/70 dark:bg-red-950/80 dark:text-red-200',
  info:
    'border-info-border bg-info-soft text-info-text dark:border-sky-800/70 dark:bg-sky-950/80 dark:text-sky-200',
};

const iconMap: Record<ToastVariant, React.ReactNode> = {
  neutral: <Info className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0 text-success dark:text-emerald-400" />,
  warning: <AlertTriangle className="h-4 w-4 shrink-0 text-warning dark:text-amber-400" />,
  error: <XCircle className="h-4 w-4 shrink-0 text-error dark:text-red-400" />,
  info: <Info className="h-4 w-4 shrink-0 text-info dark:text-sky-400" />,
};

export const Toast: React.FC<ToastProps> = ({
  variant = 'neutral',
  title,
  description,
  action,
  onDismiss,
  className,
}) => (
  <div
    role={variant === 'error' ? 'alert' : 'status'}
    aria-live={variant === 'error' ? 'assertive' : 'polite'}
    className={cn(
      'flex items-start gap-3 rounded-ds border p-3.5 shadow-soft font-sans text-sm w-full max-w-sm',
      variantStyles[variant],
      className
    )}
  >
    <span className="mt-0.5 inline-flex shrink-0" aria-hidden="true">
      {iconMap[variant]}
    </span>
    <div className="min-w-0 flex-1">
      <p className="font-semibold leading-5">{title}</p>
      {description && (
        <p className="mt-0.5 text-xs opacity-85 leading-4">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    )}
  </div>
);

export interface ToastItem {
  id: string;
  variant?: ToastVariant;
  title: string;
  description?: string;
  durationMs?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ durationMs = 4000, ...toast }: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id, durationMs }]);
      if (durationMs > 0) {
        window.setTimeout(() => dismissToast(id), durationMs);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-label="Notifications"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-[60] flex flex-col gap-2 items-end pointer-events-none"
        >
          {toasts.map((item) => (
            <div key={item.id} className="pointer-events-auto w-full sm:w-auto flex justify-end">
              <Toast
                variant={item.variant}
                title={item.title}
                description={item.description}
                onDismiss={() => dismissToast(item.id)}
              />
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
