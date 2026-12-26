import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

const variants = {
  primary: 'bg-primary text-on-primary border-transparent hover:opacity-90',
  outline:
    'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low',
  ghost:
    'bg-transparent text-on-surface border-transparent hover:bg-surface-container',
};

const sizes = {
  sm: 'h-9 px-gutter-md text-label-md',
  md: 'h-11 px-gutter-lg text-label-lg',
  icon: 'size-10 p-0',
};

export type ButtonStyleProps = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
};

/** Use on links that should look like buttons: <Link className={buttonStyles()} /> */
export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: ButtonStyleProps = {}) {
  return cn(
    'transition-state inline-flex shrink-0 cursor-pointer items-center justify-center gap-gutter-sm',
    'rounded-control border whitespace-nowrap active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  );
}

export type ButtonProps = ComponentProps<'button'> &
  ButtonStyleProps & { loading?: boolean; leftIcon?: ReactNode };

export function Button({
  variant,
  size,
  className,
  loading = false,
  leftIcon,
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      ) : (
        leftIcon
      )}
      {children}
    </button>
  );
}
