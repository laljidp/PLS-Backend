import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type InputProps = ComponentProps<'input'> & {
  label?: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  wrapperClassName?: string;
};

export function Input({
  label,
  hideLabel,
  hint,
  error,
  leftIcon,
  id,
  className,
  wrapperClassName,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-gutter-xs', wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn(
            'text-label-md text-on-surface',
            hideLabel && 'sr-only',
          )}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-on-surface-variant"
            aria-hidden
          >
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${inputId}-message` : undefined}
          className={cn(
            'transition-state h-10 w-full rounded-control border border-outline-variant bg-surface-container-low',
            'px-3 text-body-md text-on-surface placeholder:text-on-surface-variant',
            'disabled:opacity-50 aria-invalid:border-error',
            leftIcon && 'pl-9',
            className,
          )}
          {...props}
        />
      </div>
      {message && (
        <p
          id={`${inputId}-message`}
          className={cn(
            'text-label-sm',
            error ? 'text-error' : 'text-on-surface-variant',
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
