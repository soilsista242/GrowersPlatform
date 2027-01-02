import type { Metadata } from 'next';
import { AutoOpenAuth } from '@/components/auto-open-auth';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a Soil Sista account to join the pilot program.',
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4">
      <AutoOpenAuth mode="register" />
      <div className="text-center">
        <p className="text-sm font-semibold tracking-tight text-slate-900">Soil Sista</p>
        <p className="mt-1 text-sm text-slate-500">Opening registration…</p>
      </div>
    </main>
  );
}
