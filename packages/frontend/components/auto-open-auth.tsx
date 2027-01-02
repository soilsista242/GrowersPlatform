// packages/frontend/components/auto-open-auth.tsx
'use client';

import { useEffect } from 'react';
import { useAuth } from './auth-provider';
import type { AuthMode } from './auth-modal';

export function AutoOpenAuth({ mode }: { mode: AuthMode }) {
  const { openAuth } = useAuth();
  useEffect(() => {
    openAuth(mode);
  }, [mode, openAuth]);
  return null;
}