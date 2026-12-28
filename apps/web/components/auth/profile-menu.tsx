'use client';

import { useState } from 'react';
import { FaCheckCircle, FaSignOutAlt, FaTimes } from 'react-icons/fa';
import { authApi, type AuthUser } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';

type ProfileMenuProps = {
  user: AuthUser;
  onClose: () => void;
  onSignedOut: () => void;
};

export function ProfileMenu({ user, onClose, onSignedOut }: ProfileMenuProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const signOut = async () => {
    setBusy(true);
    setError('');
    try {
      await authApi.signOut();
      onSignedOut();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign out.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Profile information"
      className="absolute top-full right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-xl"
    >
      <div className="flex items-start justify-between gap-gutter-md">
        <div className="flex min-w-0 items-center gap-gutter-sm">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-label-lg text-on-primary" aria-hidden>
            {user.firstName.slice(0, 1).toUpperCase()}{user.lastName.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-title-md text-on-surface">{user.firstName} {user.lastName}</h2>
            <p className="truncate text-label-sm text-on-surface-variant">{user.email}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" aria-label="Close profile" onClick={onClose}>
          <FaTimes aria-hidden />
        </Button>
      </div>

      <dl className="mt-gutter-md space-y-gutter-sm border-t border-outline-variant pt-gutter-md text-body-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <dt className="text-on-surface-variant">Mobile</dt>
          <dd className="truncate text-right text-on-surface">{user.phone ?? 'Not added'}</dd>
        </div>
        <div className="flex items-center justify-between gap-gutter-sm">
          <dt className="text-on-surface-variant">Phone status</dt>
          <dd className="inline-flex items-center gap-1 text-label-sm text-success">
            <FaCheckCircle aria-hidden /> {user.phoneVerified ? 'Verified' : 'Unverified'}
          </dd>
        </div>
      </dl>

      {error && <p role="alert" className="mt-gutter-md text-label-sm text-error">{error}</p>}
      <Button
        variant="outline"
        className="mt-gutter-md w-full justify-center"
        loading={busy}
        onClick={signOut}
      >
        <FaSignOutAlt aria-hidden /> Sign out
      </Button>
    </section>
  );
}
