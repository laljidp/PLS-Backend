'use client';

import { FaImage } from 'react-icons/fa';
import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/cn';

export type AppImageProps = Omit<ImageProps, 'fill' | 'width' | 'height'> & {
  /** Classes for the frame: set the aspect ratio here, e.g. "aspect-[3/4]". */
  wrapperClassName?: string;
};

export function AppImage({
  src,
  alt,
  className,
  wrapperClassName,
  sizes = '100vw',
  onLoad,
  onError,
  ...props
}: AppImageProps) {
  // Tracking by src resets both states automatically when the image changes.
  const [loadedSrc, setLoadedSrc] = useState<ImageProps['src'] | null>(null);
  const [failedSrc, setFailedSrc] = useState<ImageProps['src'] | null>(null);
  const failed = failedSrc === src;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-none bg-surface-container',
        wrapperClassName,
      )}
    >
      {failed ? (
        <div
          role="img"
          aria-label={alt}
          className="absolute inset-0 flex items-center justify-center text-outline"
        >
          <FaImage className="size-8" aria-hidden />
        </div>
      ) : (
        <>
          {loadedSrc !== src && (
            <div
              className="absolute inset-0 animate-pulse bg-surface-container-high"
              aria-hidden
            />
          )}
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            className={cn('object-cover', className)}
            onLoad={(event) => {
              setLoadedSrc(src);
              onLoad?.(event);
            }}
            onError={(event) => {
              setFailedSrc(src);
              onError?.(event);
            }}
            {...props}
          />
        </>
      )}
    </div>
  );
}
