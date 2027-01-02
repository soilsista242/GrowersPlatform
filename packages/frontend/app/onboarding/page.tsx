// packages/frontend/app/onboarding/page.tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Map, Sprout } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { Button, Input, Select } from '@/components/ui';
import { farmsApi } from '@/lib/api';

const GOALS = [
  { value: 'start', label: 'Start farming' },
  { value: 'expand', label: 'Expand' },
  { value: 'increase_yield', label: 'Increase yield' },
  { value: 'increase_sales', label: 'Increase sales' },
  { value: 'other', label: 'Other' },
];

const WATER = [
  { value: 'rain', label: 'Rain' },
  { value: 'well', label: 'Well' },
  { value: 'pond', label: 'Pond' },
  { value: 'municipal', label: 'Municipal' },
  { value: 'other', label: 'Other' },
];

const STEPS = ['Details', 'Land & needs', 'Review'];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [form, setForm] = useState({
    farmer_name: '',
    phone: '',
    farm_name: '',
    island: '',
    settlement: '',
    goal: 'start' as string,
    water_source: 'rain' as string,
    soil_conditions: '',
    electricity: true,
    constraint: '',
    urgent_need: '',
    total_acres: '',
  });

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const next = () => {
    setError(null);
    if (step === 0 && (!form.farmer_name || !form.phone)) {
      setError('Farmer name and phone are required.');
      return;
    }
    setStep((value) => Math.min(value + 1, 2));
  };

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      const farm = await farmsApi.create({
        farmer_name: form.farmer_name,
        phone: form.phone,
        farm_name: form.farm_name || null,
        island: form.island || null,
        settlement: form.settlement || null,
        goal: form.goal,
        water_source: form.water_source,
        soil_conditions: form.soil_conditions || null,
        electricity: form.electricity,
        constraint: form.constraint || null,
        urgent_need: form.urgent_need || null,
        estimated_size: !form.total_acres,
      });
      setCreated(farm?.id ?? '');
      setStep(3);
    } catch (err: any) {
      if (err?.message?.includes('401') || err?.status === 401) {
        router.push('/auth/login');
        return;
      }
      setError(err?.message || 'Could not save your farm.');
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader />
        <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
          <span className="flex h-16 w-16 items-center justify-center border border-emerald-900/30 text-emerald-900">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Your farm is registered.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Your information was received. Staff will review your land and needs, then follow up with the next
            steps.
          </p>
          <Link href="/" className="mt-8">
            <Button size="lg" variant="outline" className="px-8">
              Back to home
            </Button>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Onboarding</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Get your farm on the map
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            A short set of steps to capture your farm details and needs.
          </p>
        </div>

        <ol className="mb-8 flex items-center gap-2">
          {STEPS.map((label, index) => {
            const state = index < step ? 'complete' : index === step ? 'active' : 'pending';
            return (
              <li key={label} className="flex flex-1 items-center gap-2">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center text-sm font-bold ${
                    state === 'complete'
                      ? 'border border-emerald-900 text-emerald-900'
                      : state === 'active'
                        ? 'border border-emerald-900 text-emerald-900'
                        : 'border border-slate-300 text-slate-400'
                  }`}
                >
                  {state === 'complete' ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                </span>
                <span
                  className={`hidden text-sm font-medium sm:block ${
                    state === 'active' ? 'text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {label}
                </span>
                {index < STEPS.length - 1 && <span className="h-px flex-1 bg-slate-200" />}
              </li>
            );
          })}
        </ol>

        <div className="border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {error && (
            <div className="mb-6 flex items-start gap-2 border border-red-300 bg-white px-4 py-3 text-sm text-red-800" role="alert">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{error}</span>
            </div>
          )}

          <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              {step === 0 ? <ClipboardList className="h-4 w-4 text-emerald-900" /> : <Map className="h-4 w-4 text-emerald-900" />}
              {step === 0 ? 'Farm details' : step === 1 ? 'Land & needs' : 'Review'}
            </div>
            <span className="text-xs font-medium text-slate-500">Step {step + 1} of 3</span>
          </div>

          {step === 0 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
              className="space-y-5"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Farmer name"
                  id="farmer_name"
                  value={form.farmer_name}
                  onChange={(e) => set('farmer_name', e.target.value)}
                  required
                />
                <Input
                  label="Phone"
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  required
                />
                <Input
                  label="Farm name"
                  id="farm_name"
                  value={form.farm_name}
                  onChange={(e) => set('farm_name', e.target.value)}
                />
                <Input label="Island" id="island" value={form.island} onChange={(e) => set('island', e.target.value)} />
                <Input
                  label="Settlement"
                  id="settlement"
                  value={form.settlement}
                  onChange={(e) => set('settlement', e.target.value)}
                />
                <Select
                  label="Primary goal"
                  id="goal"
                  value={form.goal}
                  onChange={(e) => set('goal', e.target.value)}
                >
                  {GOALS.map((goal) => (
                    <option key={goal.value} value={goal.value}>
                      {goal.label}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Water source"
                  id="water_source"
                  value={form.water_source}
                  onChange={(e) => set('water_source', e.target.value)}
                >
                  {WATER.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Soil conditions"
                  id="soil_conditions"
                  value={form.soil_conditions}
                  onChange={(e) => set('soil_conditions', e.target.value)}
                  placeholder="e.g. loam, sandy, high organic matter"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.electricity}
                  onChange={(e) => set('electricity', e.target.checked)}
                  className="h-4 w-4 accent-emerald-900"
                />
                Electricity access
              </label>
              <div className="flex justify-end">
                <Button type="submit" size="lg" className="gap-2 bg-emerald-900 px-8 text-white hover:bg-emerald-800">
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <Map className="h-4 w-4 text-emerald-800" />
                Land & needs
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Total acres"
                  id="total_acres"
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.total_acres}
                  onChange={(e) => set('total_acres', e.target.value)}
                  placeholder="Optional"
                />
                <Input
                  label="Constraint"
                  id="constraint"
                  value={form.constraint}
                  onChange={(e) => set('constraint', e.target.value)}
                  placeholder="e.g. limited labor"
                />
                <Input
                  label="Urgent need"
                  id="urgent_need"
                  value={form.urgent_need}
                  onChange={(e) => set('urgent_need', e.target.value)}
                  placeholder="e.g. irrigation"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Link href="/">
                  <Button variant="outline" className="w-full">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                  </Button>
                </Link>
                <Button onClick={next} size="lg" className="gap-2 bg-emerald-900 px-8 text-white hover:bg-emerald-800">
                  Review <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <ClipboardList className="h-4 w-4 text-emerald-800" />
                Review
              </div>
              <dl className="grid gap-4 sm:grid-cols-2">
                {[
                  ['Farmer', form.farmer_name],
                  ['Phone', form.phone],
                  ['Farm', form.farm_name || '—'],
                  ['Island', form.island || '—'],
                  ['Settlement', form.settlement || '—'],
                  ['Goal', GOALS.find((goal) => goal.value === form.goal)?.label ?? '—'],
                  ['Water', WATER.find((source) => source.value === form.water_source)?.label ?? '—'],
                  ['Soil conditions', form.soil_conditions || '—'],
                  ['Constraint', form.constraint || '—'],
                  ['Urgent need', form.urgent_need || '—'],
                  ['Acres', form.total_acres || 'estimated'],
                  ['Electricity', form.electricity ? 'Yes' : 'No'],
                ].map(([label, value]) => (
                  <div key={label} className="border border-slate-200 bg-white px-4 py-3 shadow-sm">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={submit} size="lg" className="gap-2 bg-emerald-900 px-8 text-white hover:bg-emerald-800" loading={loading}>
                  <Sprout className="h-4 w-4" />
                  {loading ? 'Saving…' : 'Submit farm'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}