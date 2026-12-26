'use client';

import { useState } from 'react';
import { Header, type NavLink } from '@/components/layout/header';
import { ProductCard, type Product } from '@/components/layout/product-card';

const links: NavLink[] = [
  { label: 'All Pieces', href: '/' },
  { label: 'Outerwear', href: '/outerwear' },
  { label: 'Knitwear', href: '/knitwear' },
];

const products: Product[] = [
  {
    id: 'utility-jacket',
    name: 'Cropped Utility Jacket',
    description: 'Water-repellent 320gsm cotton twill',
    price: 185,
    imageSrc: '/products/utility-jacket.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    href: '/products/utility-jacket',
  },
];

export default function HomePage() {
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [bag, setBag] = useState<{ id: string; size: string }[]>([]);

  const toggle = (id: string) =>
    setWishlist((list) =>
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id],
    );

  return (
    <>
      <Header
        links={links}
        activeHref="/"
        wishlistCount={wishlist.length}
        bagCount={bag.length}
      />
      <main className="mx-auto grid max-w-store gap-gutter-lg px-page-margin py-section sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            eager
            wishlisted={wishlist.includes(product.id)}
            onToggleWishlist={toggle}
            onAddToBag={(id, size) =>
              setBag((items) => [...items, { id, size }])
            }
          />
        ))}
      </main>
    </>
  );
}
