// packages/frontend/app/page.tsx
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  ClipboardList,
  Droplets,
  FileDown,
  FileText,
  Globe,
  Layers,
  Leaf,
  ListChecks,
  Map,
  Ruler,
  Satellite,
  ShieldCheck,
  Sprout,
  Carrot,
  Wheat,
  TreePine,
} from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { AuthButton } from '@/components/auth-button';

const METRICS = [
  { icon: Sprout, value: '25', label: 'Pilot farms' },
  { icon: Globe, value: '6', label: 'Caribbean islands' },
  { icon: Satellite, value: '100%', label: 'Satellite-first' },
  { icon: ListChecks, value: '3', label: 'Steps to overview' },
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
  { icon: ClipboardList, title: 'Register', text: 'Create an account and enter your farm details.' },
  { icon: Map, title: 'Map', text: 'Draw your boundary and classify land-use areas on satellite imagery.' },
  { icon: BarChart3, title: 'Review', text: 'Receive your auto-generated Farm Overview and Needs Summary.' },
];

const LAND_USE = [
  { label: 'Coconut', value: '42%', percent: 42, icon: TreePine, tone: 'bg-slate-500' },
  { label: 'Vegetables', value: '31%', percent: 31, icon: Carrot, tone: 'bg-slate-300' },
  { label: 'Fallow', value: '27%', percent: 27, icon: Wheat, tone: 'bg-slate-200' },
];

function LandUse() {
  return (
    <div className="border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Land use</p>
        <Layers className="h-4 w-4 text-slate-500" />
      </div>
      <div className="mt-3 flex h-3 overflow-hidden border border-slate-200">
        {LAND_USE.map((item) => (
          <div key={item.label} className={`h-full ${item.tone}`} style={{ width: `${item.percent}%` }} />
        ))}
      </div>
      <ul className="mt-3 space-y-2">
        {LAND_USE.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label} className="flex items-center gap-2 text-[11px] text-slate-600">
              <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-900" />
              <span className="flex-1">{item.label}</span>
              <span className="font-semibold tabular-nums text-slate-900">{item.value}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ProductPreview() {
  return (
    <div className="relative">
      <svg viewBox="0 0 420 320" className="h-auto w-full" role="img" aria-label="Farm boundary map">
        <rect width="420" height="320" fill="transparent" />
        <path d="M0 60C60 40 120 80 180 65S300 40 420 75V320H0Z" fill="#e4e9d9" opacity="0.6" />
        <path d="M0 150C60 130 120 180 180 160S300 135 420 170V320H0Z" fill="#d4ddc9" opacity="0.6" />
        <path
          d="M70 200L140 150L220 170L280 225L210 250L130 240Z"
          fill="none"
          stroke="#0f172a"
          strokeWidth="3"
          strokeDasharray="8 6"
        />
        <circle cx="220" cy="170" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
        <text x="24" y="300" fill="#334155" fontSize="11" fontWeight="600">
          12.4 acres
        </text>
      </svg>
      {/* floating callouts */}
      <div className="pointer-events-none absolute left-0 top-4 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold shadow-sm">Land Use: 42% Coconut, 31% Vegetables, 27% Fallow</div>
      <div className="pointer-events-none absolute right-0 top-12 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold shadow-sm">Soil Type: Loam</div>
      <div className="pointer-events-none absolute left-4 bottom-16 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold shadow-sm">Water: Ground</div>
      <div className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold shadow-sm">Needs Summary</div>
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
              </p>
              <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Farm intelligence, mapped from the soil up.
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
                  className="border border-slate-300 bg-white px-8 py-3.5 text-base text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50"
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
              <p className="mt-4 text-lg text-slate-600">Three simple steps to get your farm on the platform.</p>
            </div>
            <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, text }, index) => (
                <div key={title} className="group relative border-t-2 border-t-slate-900/20 bg-gradient-to-b from-white to-slate-50 p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center border border-slate-200 bg-white text-emerald-900">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-slate-400">0{index + 1}</span>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold text-slate-900">{title}</h3>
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
                    className="border border-slate-300 bg-white px-8 py-3.5 text-base text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50"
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
