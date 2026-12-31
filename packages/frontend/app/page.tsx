// packages/frontend/app/page.tsx
import Link from 'next/link';
import { Button } from '@/components/ui';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Link href="/" className="text-xl font-bold text-slate-900 tracking-tight">Soil Sista</Link>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/auth/login" className="text-sm text-slate-600 hover:text-slate-900">Log in</Link>
              <Link href="/onboarding">
                <Button size="sm">Get started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-12 text-center">
        <h1 className="text-4xl font-bold text-slate-900 mb-4">Farm onboarding for Soil Sista</h1>
        <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto">
          Register your farm, map your land with satellite imagery, and get an auto-generated Farm Overview and
          Needs Summary for the Soil Sista pilot program.
        </p>

        <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto mb-12">
          <FeatureCard icon="📋" title="Farmer details" description="Name, contact, farm location, and site information." />
          <FeatureCard icon="🗺️" title="Map your land" description="Draw your farm boundary and classify land-use areas on satellite imagery." />
          <FeatureCard icon="📊" title="Overview & needs" description="Auto-generated Farm Overview and editable next-action summary." />
        </div>

        <div className="flex flex-col items-center gap-4">
          <Link href="/onboarding">
            <Button size="lg" className="px-8 py-3 text-lg">Start onboarding</Button>
          </Link>
          <p className="text-sm text-slate-500">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-slate-900 hover:underline font-medium">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="text-2xl mb-3">{icon}</div>
      <h3 className="font-semibold text-slate-900 mb-1">{title}</h3>
      <p className="text-sm text-slate-500">{description}</p>
    </div>
  );
}
