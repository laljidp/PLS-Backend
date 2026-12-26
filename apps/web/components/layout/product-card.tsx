'use client';

import Link from 'next/link';
import { FaHeart } from 'react-icons/fa';
import { useId, useState } from 'react';
import { AppImage } from '@/components/ui/app-image';
import { Button, buttonStyles } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageSrc: string;
  imageAlt?: string;
  sizes: string[];
  href: string;
};

export type ProductCardProps = {
  product: Product;
  wishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  onAddToBag?: (productId: string, size: string) => void;
  currency?: string;
  /** Load eagerly for cards visible on first paint. */
  eager?: boolean;
  className?: string;
};

export function ProductCard({
  product,
  wishlisted = false,
  onToggleWishlist,
  onAddToBag,
  currency = 'USD',
  eager,
  className,
}: ProductCardProps) {
  const { id, name, description, price, imageSrc, imageAlt, sizes, href } =
    product;
  const groupName = useId();
  const [picked, setPicked] = useState<string>();
  const size = picked && sizes.includes(picked) ? picked : sizes[0];

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
  }).format(price);

  return (
    <article
      className={cn(
        'flex flex-col border border-outline-variant/50 bg-surface-container-lowest',
        className,
      )}
    >
      <div className="relative">
        <AppImage
          src={imageSrc}
          alt={imageAlt ?? name}
          loading={eager ? 'eager' : 'lazy'}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          wrapperClassName="aspect-[3/4]"
        />
        <Button
          variant="outline"
          size="icon"
          className="absolute top-3 right-3 size-9 rounded-full"
          aria-label={`Wishlist ${name}`}
          aria-pressed={wishlisted}
          onClick={() => onToggleWishlist?.(id)}
        >
          <FaHeart
            className={cn('size-4', wishlisted && 'fill-primary text-primary')}
            aria-hidden
          />
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-gutter-sm p-gutter-md">
        <div className="flex items-start justify-between gap-gutter-md">
          <h3 className="text-title-md text-on-surface">{name}</h3>
          <p className="price text-mono-md text-on-surface">{formattedPrice}</p>
        </div>
        <p className="text-body-md text-on-surface-variant">{description}</p>

        <fieldset className="flex flex-wrap gap-gutter-sm">
          <legend className="sr-only">Size for {name}</legend>
          {sizes.map((option) => (
            <label key={option} className="cursor-pointer">
              <input
                type="radio"
                name={groupName}
                value={option}
                checked={option === size}
                onChange={() => setPicked(option)}
                className="peer sr-only"
              />
              <span className="transition-state flex h-7 min-w-7 items-center justify-center rounded-control border border-outline-variant px-2 text-mono-sm peer-checked:border-on-surface peer-checked:bg-on-surface peer-checked:text-surface peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-secondary">
                {option}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="mt-auto flex gap-gutter-sm pt-gutter-sm">
          <Button
            size="sm"
            className="flex-1"
            disabled={!size}
            onClick={() => size && onAddToBag?.(id, size)}
          >
            {size ? 'Add to Bag' : 'Sold out'}
          </Button>
          <Link
            href={href}
            className={buttonStyles({ variant: 'outline', size: 'sm' })}
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
