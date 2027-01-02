// packages/frontend/components/site-header.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Leaf, Menu, X } from 'lucide-react';
import { useAuth } from './auth-provider';

const NAV_LINKS = [
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how' },
  { label: 'Onboarding', href: '/onboarding' },
];

export function SiteHeader({ variant = 'default' }: { variant?: 'default' | 'overlay' }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { openAuth } = useAuth();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className={`${variant === 'overlay' ? 'fixed inset-x-0 top-0 bg-white/80 backdrop-blur-md' : 'sticky top-0 bg-white'} z-40 border-b border-slate-200`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Soil Sista home">
          <span className="flex h-9 w-9 items-center justify-center text-emerald-900">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="text-xl font-semibold tracking-tight">Soil Sista</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`relative text-sm font-medium transition-colors hover:text-emerald-900 after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-emerald-900 after:transition-all hover:after:w-full ${
                pathname === link.href ? 'text-emerald-900' : 'text-slate-600'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="hidden rounded-full border border-[#D1D5DB] bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-900 transition-colors hover:bg-white sm:inline"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => openAuth('register')}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
          >
            Get started <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center border border-slate-200 text-slate-900 transition-colors hover:bg-slate-50 md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        className={`fixed inset-0 z-30 bg-slate-950/40 transition-opacity md:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        className={`fixed right-0 top-0 z-40 flex h-full w-full max-w-sm flex-col bg-white shadow-xl transition-transform duration-200 md:hidden ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <span className="text-base font-semibold tracking-tight">Menu</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center border border-slate-200 text-slate-900 transition-colors hover:bg-slate-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 px-4 py-6" aria-label="Mobile">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="border-b border-slate-100 py-4 text-lg font-medium text-slate-900 transition-colors hover:text-emerald-900"
            >
              {link.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openAuth('login');
            }}
            className="flex items-center justify-between border-b border-slate-100 py-4 text-lg font-medium text-slate-900 transition-colors hover:text-emerald-900"
          >
            Log in
          </button>
        </nav>
        <div className="mt-auto border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openAuth('register');
            }}
            className="flex w-full items-center justify-center gap-2 bg-emerald-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
          >
            Get started <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}