// packages/frontend/app/auth/register/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { Button, Input, Select } from '@/components/ui';

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const form = new FormData(e.currentTarget as HTMLFormElement);
      await authApi.register({
        name: form.get('name'),
        email: form.get('email'),
        phone: form.get('phone') || undefined,
        password: form.get('password'),
        role: 'farmer',
      });
      router.push('/onboarding');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Create account</h2>
        {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Full name" id="name" required />
          <Input label="Email" id="email" type="email" required />
          <Input label="Phone" id="phone" type="tel" />
          <Select label="Role" id="role" defaultValue="farmer">
            <option value="farmer">Farmer</option>
            <option value="staff">Staff</option>
          </Select>
          <Input label="Password" id="password" type="password" minLength={6} required />
          <Button type="submit" className="w-full" loading={loading}>
            Create account
          </Button>
        </form>
        <p className="mt-6 text-sm text-slate-600 text-center">
          Already have an account?{' '}
          <a href="/auth/login" className="text-slate-900 hover:underline font-medium">Log in</a>
        </p>
      </Card>
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm p-8 ${className}`}>{children}</div>
  );
}
