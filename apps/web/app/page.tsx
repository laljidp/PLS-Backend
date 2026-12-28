'use client';

import { useEffect, useState } from 'react';
import { Header, type NavLink } from '@/components/layout/header';
import { ProductCard, type Product } from '@/components/layout/product-card';
import { AuthModal } from '@/components/auth/auth-modal';
import { authApi, type AuthUser } from '@/lib/auth-api';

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
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authApi.currentUser()
      .then((currentUser) => { if (active) setUser(currentUser); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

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
        user={user}
        authLoading={authLoading}
        onSignIn={() => setAuthOpen(true)}
        onSignedOut={() => setUser(null)}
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
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={setUser}
      />
    </>
  );
}
