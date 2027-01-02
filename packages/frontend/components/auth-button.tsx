// packages/frontend/components/auth-button.tsx
'use client';

import { ArrowRight } from 'lucide-react';
import { useAuth } from './auth-provider';
import type { AuthMode } from './auth-modal';

export function AuthButton({
  mode = 'register',
  children,
  className = 'bg-emerald-900 px-6 py-3 text-base text-white hover:bg-emerald-800',
  showIcon = true,
}: {
  mode?: AuthMode;
  children: React.ReactNode;
  className?: string;
  showIcon?: boolean;
}) {
  const { openAuth } = useAuth();
  return (
    <button
      type="button"
      onClick={() => openAuth(mode)}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors ${className}`}
    >
      {children}
      {showIcon && <ArrowRight className="h-4 w-4" />}
    </button>
  );
}