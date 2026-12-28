'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FaArrowLeft, FaCheck, FaTimes } from 'react-icons/fa';
import { authApi, type AuthUser } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Mode = 'sign-in' | 'sign-up';
type Step = 'details' | 'code' | 'mfa' | 'success';

type AuthModalProps = {
  open: boolean;
  onClose: () => void;
  onAuthenticated?: (user: AuthUser) => void;
};

const phonePattern = '^\\+[1-9][0-9]{7,14}$';

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>('sign-in');
  const [step, setStep] = useState<Step>('details');
  const [phone, setPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = oldOverflow;
    };
  }, [open]);

  const closeFromIcon = () => {
    if (busy || closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 220);
  };

  if (!open) return null;

  const finish = async () => {
    const user = await authApi.currentUser();
    setStep('success');
    onAuthenticated?.(user);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (step === 'details' && mode === 'sign-up') {
        await authApi.signUp({ firstName, lastName, email, phone });
        setStep('code');
      } else if (step === 'details') {
        await authApi.requestOtp(phone, mode);
        setStep('code');
      } else if (step === 'code') {
        const result = await authApi.verifyOtp(phone, code, mode);
        if (result.mfaRequired) {
          setCode('');
          setStep('mfa');
        } else await finish();
      } else if (step === 'mfa') {
        await authApi.verifyMfa(code);
        await finish();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    setStep('details');
    setCode('');
    setError('');
  };

  const requestAgain = async () => {
    setBusy(true);
    setError('');
    try {
      await authApi.requestOtp(phone, mode);
      setCode('');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not resend the code.',
      );
    } finally {
      setBusy(false);
    }
  };

  const title =
    step === 'code'
      ? 'Check your messages'
      : step === 'mfa'
        ? 'Extra verification'
        : step === 'success'
          ? 'You’re signed in'
          : mode === 'sign-in'
            ? 'Welcome back'
            : 'Create your account';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim/55 p-gutter-md backdrop-blur-sm ${closing ? 'animate-auth-overlay-exit' : 'animate-auth-overlay-enter'}`}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className={`relative my-auto w-full max-w-md rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-2xl sm:p-gutter-xl ${closing ? 'animate-auth-modal-exit' : 'animate-auth-modal-enter'}`}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close sign in dialog"
          onClick={closeFromIcon}
          disabled={busy}
          className="absolute top-gutter-md right-gutter-md"
        >
          <FaTimes aria-hidden />
        </Button>

        {step === 'code' && (
          <Button
            variant="ghost"
            size="sm"
            className="mb-gutter-md -ml-2"
            onClick={() => {
              setStep('details');
              setError('');
            }}
            disabled={busy}
          >
            <FaArrowLeft aria-hidden /> Change number
          </Button>
        )}

        <p className="mb-2 text-label-md uppercase tracking-[0.16em] text-primary">
          PLS clothing
        </p>
        <h2
          id="auth-modal-title"
          className="font-display text-headline-md text-on-surface"
        >
          {title}
        </h2>
        <p className="mt-2 max-w-sm text-body-md text-on-surface-variant">
          {step === 'code' ? (
            <>
              We sent a six-digit code to{' '}
              <span className="font-semibold text-on-surface">{phone}</span>.
            </>
          ) : step === 'mfa' ? (
            'Enter the code from your authenticator app to finish signing in.'
          ) : step === 'success' ? (
            'Your phone number is verified and your session is ready.'
          ) : mode === 'sign-in' ? (
            'Sign in securely with a one-time code sent to your mobile.'
          ) : (
            'Add your details and we’ll text a code to verify your number.'
          )}
        </p>

        {step === 'details' && (
          <div
            className="mt-gutter-lg grid grid-cols-2 rounded-control bg-surface-container p-1"
            role="tablist"
            aria-label="Account action"
          >
            {(['sign-in', 'sign-up'] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={mode === item}
                onClick={() => changeMode(item)}
                className={`rounded-control px-gutter-md py-2 text-label-md transition-state ${mode === item ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                {item === 'sign-in' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>
        )}

        {step === 'success' ? (
          <div className="mt-gutter-xl">
            <div className="mb-gutter-lg mx-auto my-5 flex size-12 items-center justify-center rounded-full bg-tertiary-container/20 text-tertiary">
              <FaCheck aria-hidden />
            </div>
            <p className="text-body-md text-on-surface-variant">
              Close this window to continue shopping.
            </p>
          </div>
        ) : (
          <form
            className="mt-gutter-lg flex flex-col gap-gutter-md"
            onSubmit={submit}
          >
            {step === 'details' && mode === 'sign-up' && (
              <>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <Input
                    label="First name"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    maxLength={80}
                  />
                  <Input
                    label="Last name"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    maxLength={80}
                  />
                </div>
                <Input
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </>
            )}

            {step === 'details' && (
              <Input
                label="Mobile number"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+1 555 123 4567"
                pattern={phonePattern}
                title="Enter a number in international format, for example +15551234567."
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/[\s()-]/g, ''))
                }
                required
                hint="Include your country code, for example +1."
              />
            )}

            {step === 'code' && (
              <Input
                label="6-digit verification code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                required
                className="h-14 text-center font-mono text-headline-md tracking-[0.35em]"
              />
            )}

            {step === 'mfa' && (
              <Input
                label="Authenticator code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 8))
                }
                required
                minLength={6}
                maxLength={8}
                placeholder="6-digit code"
              />
            )}

            {error && (
              <p
                role="alert"
                className="rounded-control bg-error-container px-gutter-md py-2 text-body-md text-on-error-container"
              >
                {error}
              </p>
            )}

            <Button type="submit" loading={busy} className="mt-1 w-full">
              {step === 'code'
                ? 'Verify and sign in'
                : step === 'mfa'
                  ? 'Complete sign in'
                  : mode === 'sign-in'
                    ? 'Send one-time code'
                    : 'Create account and send code'}
            </Button>

            {step === 'code' && (
              <button
                type="button"
                className="self-center text-label-md text-primary underline-offset-4 hover:underline disabled:opacity-50"
                onClick={requestAgain}
                disabled={busy}
              >
                Resend code
              </button>
            )}
          </form>
        )}

        <p className="mt-gutter-lg text-center text-label-sm text-on-surface-variant">
          By continuing, you agree to our{' '}
          <a href="#terms" className="text-primary underline">
            Terms
          </a>{' '}
          and{' '}
          <a href="#privacy" className="text-primary underline">
            Privacy Policy
          </a>
          .
        </p>
      </section>
    </div>
  );
}
