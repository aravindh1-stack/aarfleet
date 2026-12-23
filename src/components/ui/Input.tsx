import React, { useId } from 'react';
import { cn } from './cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  wrapperClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      leftIcon,
      rightIcon,
      id,
      className,
      wrapperClassName,
      disabled,
      required,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;
    const hasMessage = Boolean(error || helperText);

    return (
      <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-neutral-800 dark:text-neutral-200 font-sans"
          >
            {label}
            {required && (
              <span className="ml-0.5 text-error dark:text-red-400" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="pointer-events-none absolute left-3 inline-flex items-center text-neutral-400 dark:text-neutral-500"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={hasMessage ? messageId : undefined}
            className={cn(
              'w-full min-h-[44px] sm:min-h-[40px] rounded-ds border bg-white px-3 text-sm font-sans text-neutral-900 placeholder:text-neutral-400 transition-colors duration-150',
              'dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500',
              'focus:outline-none focus:ring-2 focus:ring-offset-0',
              error
                ? 'border-error focus:border-error focus:ring-error/20 dark:border-red-500 dark:focus:ring-red-500/25'
                : 'border-neutral-300 focus:border-primary-600 focus:ring-primary-500/20 dark:border-neutral-700 dark:focus:border-primary-400 dark:focus:ring-primary-400/25',
              'disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed dark:disabled:bg-neutral-800/70 dark:disabled:text-neutral-500',
              Boolean(leftIcon) && 'pl-9',
              Boolean(rightIcon) && 'pr-9',
              className
            )}
            {...props}
          />

          {rightIcon && (
            <span className="absolute right-3 inline-flex items-center text-neutral-400 dark:text-neutral-500">
              {rightIcon}
            </span>
          )}
        </div>

        {hasMessage && (
          <p
            id={messageId}
            className={cn(
              'text-xs font-sans',
              error
                ? 'text-error dark:text-red-400 font-medium'
                : 'text-neutral-500 dark:text-neutral-400'
            )}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
