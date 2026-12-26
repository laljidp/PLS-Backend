import { FaChevronCircleDown } from 'react-icons/fa';
import { useId, type ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type SelectOption = { value: string; label: string; disabled?: boolean };

export type SelectProps = Omit<ComponentProps<'select'>, 'children'> & {
  label: string;
  options: SelectOption[];
  /** "inline" renders "Size: [All sizes]" like the filter bar. */
  layout?: 'inline' | 'stacked';
  wrapperClassName?: string;
};

export function Select({
  label,
  options,
  layout = 'stacked',
  id,
  className,
  wrapperClassName,
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <div
      className={cn(
        'flex gap-gutter-xs',
        layout === 'inline' ? 'items-center gap-gutter-sm' : 'flex-col',
        wrapperClassName,
      )}
    >
      <label
        htmlFor={selectId}
        className="text-label-md text-on-surface-variant"
      >
        {label}
        {layout === 'inline' && ':'}
      </label>
      <div className="relative">
        <select
          id={selectId}
          className={cn(
            'transition-state h-9 w-full cursor-pointer appearance-none rounded-control border border-outline-variant',
            'bg-surface-container-lowest pr-9 pl-3 text-label-md text-on-surface disabled:opacity-50',
            className,
          )}
          {...props}
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <FaChevronCircleDown
          className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
          aria-hidden
        />
      </div>
    </div>
  );
}
