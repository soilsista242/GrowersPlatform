import type { Metadata } from 'next';
import { AutoOpenAuth } from '@/components/auto-open-auth';

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to your Soil Sista account.',
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4">
      <AutoOpenAuth mode="login" />
      <div className="text-center">
        <p className="text-sm font-semibold tracking-tight text-slate-900">Soil Sista</p>
        <p className="mt-1 text-sm text-slate-500">Opening sign in…</p>
      </div>
    </main>
  );
}
