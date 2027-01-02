// packages/frontend/components/auth-provider.tsx
'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthModal, AuthMode } from './auth-modal';

const AuthContext = createContext<{ openAuth: (mode?: AuthMode) => void }>({
  openAuth: () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<{ open: boolean; mode: AuthMode }>({ open: false, mode: 'login' });

  const openAuth = useCallback((mode: AuthMode = 'login') => setState({ open: true, mode }), []);
  const close = useCallback(() => setState((value) => ({ ...value, open: false })), []);

  const success = useCallback(() => {
    setState({ open: false, mode: 'login' });
    router.push('/onboarding');
    router.refresh();
  }, [router]);

  return (
    <AuthContext.Provider value={{ openAuth }}>
      {children}
      <AuthModal open={state.open} initialMode={state.mode} onClose={close} onSuccess={success} />
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);