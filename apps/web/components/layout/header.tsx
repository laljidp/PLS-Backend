'use client';

import { FaHeart, FaSearch, FaShoppingBag, FaUser } from 'react-icons/fa';
import { BiMenu, BiX } from 'react-icons/bi';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { ProfileMenu } from '@/components/auth/profile-menu';
import type { AuthUser } from '@/lib/auth-api';

export type NavLink = { label: string; href: string };

export type HeaderProps = {
  brand?: string;
  links: NavLink[];
  activeHref?: string;
  wishlistCount?: number;
  bagCount?: number;
  user?: AuthUser | null;
  authLoading?: boolean;
  onSearch?: (query: string) => void;
  onSignIn?: () => void;
  onSignedOut?: () => void;
  onWishlistClick?: () => void;
  onBagClick?: () => void;
};

export function Header({
  brand = 'PLS clothing',
  links,
  activeHref,
  wishlistCount = 0,
  bagCount = 0,
  user = null,
  authLoading = false,
  onSearch,
  onSignIn,
  onSignedOut,
  onWishlistClick,
  onBagClick,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const search = (className: string) => (
    <form
      role="search"
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        const query = new FormData(event.currentTarget).get('q');
        onSearch?.(String(query ?? '').trim());
        setMenuOpen(false);
      }}
    >
      <Input
        type="search"
        name="q"
        label="Search garments"
        hideLabel
        placeholder="Search garments"
        leftIcon={<FaSearch className="size-4" />}
      />
    </form>
  );

  const nav = (className: string) => (
    <nav aria-label="Categories" className={className}>
      {links.map((link) => {
        const active = link.href === activeHref;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
            className={cn(
              'transition-state border-b-2 py-1 text-label-md whitespace-nowrap',
              active
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface hover:text-primary',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant/50 bg-surface-container-lowest">
      <div className="mx-auto flex h-16 max-w-store items-center gap-gutter-sm px-gutter-md md:px-page-margin">
        <Button
          variant="ghost"
          size="icon"
          className="xl:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <BiX className="size-5" aria-hidden />
          ) : (
            <BiMenu className="size-5" aria-hidden />
          )}
        </Button>

        <Link
          href="/"
          className="flex items-center gap-gutter-sm font-display text-title-lg whitespace-nowrap"
        >
          <span className="size-2 bg-primary" aria-hidden />
          {brand}
        </Link>

        {nav('mx-auto hidden gap-gutter-md xl:flex')}

        <div className="ml-auto flex items-center gap-gutter-sm xl:ml-0">
          {search('hidden w-52 md:block')}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="max-sm:size-10 max-sm:px-0"
              loading={authLoading}
              onClick={() => {
                if (authLoading) return;
                if (user) setProfileOpen((value) => !value);
                else onSignIn?.();
              }}
              aria-expanded={user ? profileOpen : undefined}
              aria-label={authLoading ? 'Checking account status' : user ? `Account for ${user.firstName} ${user.lastName}` : 'Sign in with OTP'}
            >
              {!authLoading && <>
                <FaUser className="size-4" aria-hidden />
                <span className="max-sm:hidden">{user ? user.firstName : 'Sign In / OTP'}</span>
              </>}
            </Button>
            {user && profileOpen && (
              <ProfileMenu
                user={user}
                onClose={() => setProfileOpen(false)}
                onSignedOut={() => {
                  setProfileOpen(false);
                  onSignedOut?.();
                }}
              />
            )}
          </div>
          <Button
            variant="outline"
            size="icon"
            className="relative"
            onClick={onWishlistClick}
            aria-label={`Wishlist, ${wishlistCount} items`}
          >
            <FaHeart className="size-4" aria-hidden />
            {wishlistCount > 0 && (
              <span className="price absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-label-sm text-on-primary">
                {wishlistCount}
              </span>
            )}
          </Button>
          <Button
            size="sm"
            className="h-10"
            onClick={onBagClick}
            aria-label={`Bag, ${bagCount} items`}
          >
            <FaShoppingBag className="size-4" aria-hidden />
            <span className="max-sm:hidden">Bag</span>
            <span className="price">({bagCount})</span>
          </Button>
        </div>
      </div>

      {menuOpen && (
        <div className="flex flex-col gap-gutter-md border-t border-outline-variant/50 p-gutter-md xl:hidden">
          {search('md:hidden')}
          {nav('flex flex-col items-start gap-gutter-sm')}
        </div>
      )}
    </header>
  );
}
