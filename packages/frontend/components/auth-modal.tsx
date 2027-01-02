// packages/frontend/components/auth-modal.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Eye, EyeOff, Sprout, X } from 'lucide-react';
import { authApi } from '@/lib/api';

export type AuthMode = 'login' | 'register';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
  onSuccess: () => void;
}

type View = AuthMode | 'forgot';

export function AuthModal({ open, initialMode = 'login', onClose, onSuccess }: AuthModalProps) {
  const [view, setView] = useState<View>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setView(initialMode);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => {
      if (view === 'register') nameRef.current?.focus();
      else if (view === 'forgot') emailRef.current?.focus();
      else passwordRef.current?.focus();
    }, 60);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      clearTimeout(timer);
    };
  }, [open, view, onClose]);

  if (!open) return null;

  const switchView = (next: View) => {
    setView(next);
    setError(null);
    setSent(false);
    setShowPassword(false);
  };

  const submit = async () => {
    setError(null);
    if (view === 'forgot') {
      if (!email) {
        setError('Enter your email address.');
        return;
      }
      setLoading(true);
      try {
        await authApi.forgotPassword({ email });
        setSent(true);
      } catch (err: any) {
        setError(err?.message || 'Could not request a password reset.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (view === 'register') {
      if (!name || !email || !password) {
        setError('All fields are required.');
        return;
      }
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    } else if (!email || !password) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      if (view === 'register') {
        await authApi.register({ name, email, password });
        onSuccess();
      } else {
        await authApi.login({ email, password });
        onSuccess();
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const title = view === 'register' ? 'Create your account' : view === 'forgot' ? 'Reset password' : 'Welcome back';
  const subtitle =
    view === 'register'
      ? 'Start with a short registration to join the Soil Sista pilot.'
      : view === 'forgot'
        ? 'Enter the email on your account and we will send reset instructions.'
        : 'Log in to continue to your farm.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-slate-950/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-md border border-slate-200 bg-white shadow-xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication dialog"
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="mb-4 flex items-center gap-2">
            <Sprout className="h-4 w-4 text-emerald-900" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Soil Sista</span>
          </div>
          <h2 id="auth-modal-title" className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>

          <div className="mt-6 grid grid-cols-2 gap-1 border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'login', label: 'Log in' },
                { id: 'register', label: 'Create account' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchView(tab.id)}
                aria-pressed={view === tab.id}
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  view === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
<div className="mt-4 flex items-start gap-2 border border-red-300 bg-white px-3 py-2 text-sm text-red-800" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <span>{error}</span>
          </div>
          )}

          {view === 'forgot' ? (
            <div className="mt-6">
              {sent ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-2 text-sm text-emerald-900">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>If an account matches that email, reset instructions have been sent.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchView('login')}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-900 hover:underline"
                  >
                    Back to sign in <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label htmlFor="auth-email" className="mb-1 block text-sm font-medium text-slate-700">
                      Email
                    </label>
                    <input
                      id="auth-email"
                      ref={emailRef}
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="block w-full border border-slate-300 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 bg-emerald-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {loading ? 'Sending…' : 'Send reset instructions'}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView('login')}
                    className="text-sm font-medium text-slate-600 hover:text-slate-900"
                  >
                    Back to sign in
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="mt-6 space-y-4"
            >
              {view === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-sm font-medium text-slate-700">
                    Name
                  </label>
                  <input
                    id="auth-name"
                    ref={nameRef}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="block w-full border border-slate-300 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-900"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  id="auth-email"
                  ref={emailRef}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="block w-full border border-slate-300 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-900"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={view === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="block w-full border border-slate-300 px-3 py-2 pr-16 text-slate-900 placeholder-slate-400 focus:border-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 inline-flex h-7 -translate-y-1/2 items-center px-2 text-slate-500 hover:text-slate-900"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {view === 'register' && (
                <div>
                  <label htmlFor="auth-confirm" className="mb-1 block text-sm font-medium text-slate-700">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    className="block w-full border border-slate-300 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-900"
                  />
                </div>
              )}

              {view === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchView('forgot')}
                    className="text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 bg-emerald-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
              >
                {loading ? 'Please wait…' : view === 'register' ? 'Create account' : 'Log in'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          )}

          <p className="mt-6 text-xs leading-relaxed text-slate-500">
            By continuing you agree to the Soil Sista pilot terms and privacy policy.
          </p>
        </div>
      </div>
    </div>
  );
}