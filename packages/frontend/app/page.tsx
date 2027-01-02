// packages/frontend/app/page.tsx
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ClipboardList,
  FileDown,
  Globe,
  Leaf,
  ListChecks,
  Map,
  Satellite,
  ShieldCheck,
  Sprout,
  TreePine,
} from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { AuthButton } from '@/components/auth-button';

const METRICS = [
  { icon: Sprout, value: '25', label: 'Pilot farms' },
  { icon: Globe, value: '6', label: 'Caribbean islands' },
  { icon: Satellite, value: '100%', label: 'Satellite-first' },
  { icon: ListChecks, value: '4', label: 'Steps to overview' },
];

const FEATURES = [
  {
    icon: ClipboardList,
    title: 'Farmer & site details',
    description:
      'Capture farmer contact, farm name, island/settlement, producer type, and site information in one guided flow.',
  },
  {
    icon: Map,
    title: 'Satellite mapping',
    description:
      'Draw boundaries and classify land-use areas on high-resolution satellite imagery with precise area calculations.',
  },
  {
    icon: BarChart3,
    title: 'Overview & needs',
    description:
      'Auto-generated Farm Overview and editable Farm Needs Summary with follow-up tracking for staff.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure access',
    description:
      'JWT-based authentication with role-based access for farmers and authorized staff views.',
  },
  {
    icon: TreePine,
    title: 'Regional reach',
    description:
      'Built for farms across The Bahamas and the wider Caribbean, with local context in mind.',
  },
  {
    icon: FileDown,
    title: 'Staff exports',
    description:
      'Authorized staff can review farms, update follow-ups, and export data as CSV or JSON.',
  },
];

const STEPS = [
  {
    icon: Satellite,
    title: 'Satellite',
    text: 'Capture high-resolution imagery of your parcel and let the platform orient the map to your boundary.',
  },
  {
    icon: Map,
    title: 'Boundary',
    text: 'Trace the property line once and classify land-use areas with precise acreage calculations.',
  },
  {
    icon: Sprout,
    title: 'Farm',
    text: 'Review the auto-generated Farm Overview, soil and water profile, and land-use mix in one place.',
  },
  {
    icon: ListChecks,
    title: 'Action',
    text: 'Get prioritized follow-ups like irrigation timing and soil tests, then track them to completion.',
  },
];

function ProductPreview() {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-0 -translate-y-3 rounded-[2rem] bg-gradient-to-b from-emerald-100/70 via-amber-50/50 to-slate-100/70"
      />
      <div className="relative rounded-[2rem] bg-gradient-to-b from-slate-50/90 to-emerald-50/70 p-4 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.55)] sm:p-6">
        <svg viewBox="0 0 420 320" className="h-auto w-full" role="img" aria-label="Farm boundary map">
          <defs>
            <linearGradient id="land-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e6ebd6" />
              <stop offset="100%" stopColor="#c9d6b0" />
            </linearGradient>
            <linearGradient id="land-b" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d7dfC2" />
              <stop offset="100%" stopColor="#b7c89d" />
            </linearGradient>
          </defs>
          <path d="M-30 96C20 48 96 26 172 54s128-30 196 12c54 32 40 116-16 150-48 28-120 44-196 26-92-22-158-4-212-28C-48 150-44 116-30 96Z" fill="url(#land-a)" />
          <path d="M-20 178C48 148 120 186 190 164s140-28 210 6 40 92-42 120c-88 30-176 6-262-18-70-20-96-52-88-92Z" fill="url(#land-b)" opacity="0.95" />
          <path d="M70 200L140 150L220 170L280 225L210 250L130 240Z" fill="none" stroke="#0f172a" strokeWidth="3" strokeDasharray="8 6" strokeLinejoin="round" />
          <circle cx="220" cy="170" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
          <text x="24" y="300" fill="#334155" fontSize="11" fontWeight="600">
            12.4 acres
          </text>
        </svg>

        <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold shadow-sm">
          Land Use: 42% Coconut, 31% Vegetables, 27% Fallow
        </div>
        <div className="pointer-events-none absolute right-4 top-14 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold shadow-sm">
          Soil Type: Loam
        </div>
        <div className="pointer-events-none absolute bottom-20 left-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold shadow-sm">
          Water: Ground
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 max-w-[15rem] rounded-2xl bg-white/95 p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-900">
            <ListChecks className="h-3.5 w-3.5 text-emerald-900" /> Needs Summary
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
              Irrigation due soon
            </span>
            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-900">
              Soil test completed
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader variant="overlay" />

      <main>
        <section className="relative overflow-hidden border-b border-slate-200 bg-white">
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20 lg:px-8">
            <div>
              <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
                <Satellite className="h-4 w-4 text-emerald-900" />
                Soil Sista pilot
                <span className="h-px w-6 bg-slate-900/20" aria-hidden="true" />
                25 farms
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Open cohort
                </span>
              </p>
              <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Farm intelligence,
                <br className="hidden lg:block" />
                mapped from the soil up.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
                Map land boundaries using satellite imagery and generate instant Farm Overviews and
                Needs Summaries.
              </p>
              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <AuthButton mode="register" className="bg-emerald-900 px-8 py-3.5 text-base text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md">
                  Start onboarding
                </AuthButton>
                <AuthButton
                  mode="login"
                  showIcon={false}
                  className="border border-[#D1D5DB] bg-slate-50 px-8 py-3.5 text-base text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9CA3AF] hover:bg-white"
                >
                  Log in
                </AuthButton>
              </div>
              <p className="mt-6 text-sm text-slate-500">
                Pilot for 25 farms across The Bahamas and the Caribbean.
              </p>
            </div>

            <ProductPreview />
          </div>
        </section>

        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              {METRICS.map((metric) => {
                const Icon = metric.icon;
                return (
                  <div key={metric.label} className="border-l-2 border-slate-900/20 pl-4">
                    <Icon className="h-4 w-4 text-emerald-900" />
                    <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{metric.value}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {metric.label}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              Pilot program in collaboration with regional agricultural partners.
            </p>
          </div>
        </section>

        <section id="features" className="bg-gradient-to-b from-white to-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-600">Platform</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Everything you need to get started
              </h2>
              <p className="mt-4 text-lg text-slate-600">
                A complete onboarding, mapping, and follow-up platform for farmers and authorized staff.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div key={title} className="group relative border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
                  <ArrowUpRight className="absolute right-5 top-5 h-4 w-4 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:text-emerald-900" />
                  <div className="flex h-10 w-10 items-center justify-center border border-slate-200 bg-white text-emerald-900">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-600">Process</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">How it works</h2>
              <p className="mt-4 text-lg text-slate-600">
                Four steps from satellite image to a prioritized action plan.
              </p>
            </div>
            <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: Icon, title, text }, index) => (
                <div
                  key={title}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-900 text-white shadow-sm">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-8 shadow-sm sm:p-12">
              <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-900">
                    <Sprout className="h-4 w-4" /> Get started
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                    Ready to get your farm on the map?
                  </h2>
                  <p className="mt-4 text-lg text-slate-600">
                    Join the Soil Sista pilot program and turn your farm data into actionable insight.
                  </p>
                </div>
                <div className="flex flex-col items-stretch gap-3 sm:flex-row">
                  <AuthButton mode="register" className="bg-emerald-900 px-8 py-3.5 text-base text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md">
                    Start onboarding
                  </AuthButton>
                  <AuthButton
                    mode="login"
                    showIcon={false}
                    className="border border-[#D1D5DB] bg-slate-50 px-8 py-3.5 text-base text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9CA3AF] hover:bg-white"
                  >
                    Log in
                  </AuthButton>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-emerald-900" />
            <span className="text-sm font-semibold text-slate-900">Soil Sista</span>
          </div>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Globe className="h-4 w-4 text-emerald-900" />
            Pilot program. &copy; {new Date().getFullYear()} Soil Sista.
          </p>
        </div>
      </footer>
    </div>
  );
}