'use client';

import { useState, type ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type SwitchProps = Omit<ComponentProps<'button'>, 'onChange'> & {
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export function Switch({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  className,
  onClick,
  ...props
}: SwitchProps) {
  const [internal, setInternal] = useState(defaultChecked);
  const isOn = checked ?? internal;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      className={cn(
        'inline-flex cursor-pointer items-center gap-gutter-sm disabled:opacity-50',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        setInternal(!isOn);
        onCheckedChange?.(!isOn);
      }}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          'transition-state relative h-6 w-11 rounded-full border',
          isOn
            ? 'border-primary bg-primary'
            : 'border-outline bg-surface-container-highest',
        )}
      >
        <span
          className={cn(
            'transition-state absolute top-0.5 left-0.5 size-4.5 rounded-full',
            isOn ? 'translate-x-5 bg-on-primary' : 'bg-outline',
          )}
        />
      </span>
      <span className="text-label-lg text-on-surface">{label}</span>
    </button>
  );
}
