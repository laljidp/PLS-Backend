import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Teach tailwind-merge the custom tokens from globals.css, so that
 *  e.g. `text-label-lg` (size) does not cancel `text-on-primary` (color). */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'display-lg',
        'display-lg-mobile',
        'headline-lg',
        'headline-lg-mobile',
        'headline-md',
        'title-lg',
        'title-md',
        'body-lg',
        'body-md',
        'label-lg',
        'label-md',
        'label-sm',
        'mono-md',
        'mono-sm',
      ],
      spacing: [
        'gutter-xs',
        'gutter-sm',
        'gutter-md',
        'gutter-lg',
        'gutter-xl',
        'section',
        'page-margin',
      ],
      radius: ['control'],
    },
  },
});

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
