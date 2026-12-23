import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      helperText,
      error,
      options,
      placeholder,
      id,
      className,
      wrapperClassName,
      disabled,
      required,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const messageId = `${selectId}-message`;
    const hasMessage = Boolean(error || helperText);

    return (
      <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
        {label && (
          <label
            htmlFor={selectId}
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
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={hasMessage ? messageId : undefined}
            className={cn(
              'w-full min-h-[44px] sm:min-h-[40px] appearance-none rounded-ds border bg-white pl-3 pr-9 text-sm font-sans text-neutral-900 transition-colors duration-150 cursor-pointer',
              'dark:bg-neutral-900 dark:text-neutral-100',
              'focus:outline-none focus:ring-2 focus:ring-offset-0',
              error
                ? 'border-error focus:border-error focus:ring-error/20 dark:border-red-500 dark:focus:ring-red-500/25'
                : 'border-neutral-300 focus:border-primary-600 focus:ring-primary-500/20 dark:border-neutral-700 dark:focus:border-primary-400 dark:focus:ring-primary-400/25',
              'disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed dark:disabled:bg-neutral-800/70 dark:disabled:text-neutral-500',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled={required}>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <ChevronDown
            className="pointer-events-none absolute right-3 h-4 w-4 text-neutral-500 dark:text-neutral-400"
            aria-hidden="true"
          />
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

Select.displayName = 'Select';
