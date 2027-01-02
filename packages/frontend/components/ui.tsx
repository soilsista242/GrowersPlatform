// packages/frontend/components/ui.tsx
import * as React from 'react';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  asChild?: boolean;
};

export function Button({ className = '', variant = 'primary', size = 'md', disabled, loading, asChild, children, ...props }: ButtonProps) {
  const base = 'inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variants: Record<string, string> = {
    primary: 'bg-emerald-900 text-white focus:ring-emerald-900 hover:bg-emerald-800',
    secondary: 'bg-slate-100 text-slate-900 focus:ring-slate-200 hover:bg-slate-200',
    outline: 'border border-slate-300 bg-transparent text-slate-900 focus:ring-slate-400 hover:bg-slate-50',
    ghost: 'bg-transparent text-slate-600 focus:ring-slate-300 hover:bg-slate-100',
    destructive: 'bg-red-600 text-white focus:ring-red-600 hover:bg-red-700',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  if (asChild) {
    return React.Children.only(children);
  }
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} disabled={disabled || loading} {...props}>
      {children}
    </button>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string };

export function Input({ label, error, className = '', id, ...props }: InputProps) {
  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor={id}>{label}</label>}
      <input
        id={id}
        className={`block w-full rounded-lg border px-3 py-2 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent ${
          error ? 'border-red-500 focus:ring-red-500' : 'border-slate-300'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string };

export function Select({ label, error, className = '', id, ...props }: SelectProps) {
  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor={id}>{label}</label>}
      <select
        id={id}
        className={`block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent ${
          error ? 'border-red-500 focus:ring-red-500' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string };

export function Textarea({ label, error, className = '', id, ...props }: TextareaProps) {
  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor={id}>{label}</label>}
      <textarea
        id={id}
        className={`block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent ${
          error ? 'border-red-500 focus:ring-red-500' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

type CardProps = { children: React.ReactNode; className?: string; header?: string };

export function Card({ children, className = '', header }: CardProps) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm p-6 ${className}`}>
      {header && <h2 className="text-lg font-semibold text-slate-900 mb-4">{header}</h2>}
      {children}
    </div>
  );
}

type StepperProps = { current: number; steps: { label: string }[] };

export function Stepper({ current, steps }: StepperProps) {
  return (
    <div className="mb-6">
      <div className="flex items-center">
        {steps.map((step, i) => {
          const active = i === current;
          const completed = i < current;
          return (
            <React.Fragment key={step.label}>
              <div className={`flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                completed
                  ? 'border border-emerald-900 text-emerald-900'
                  : active
                    ? 'border border-slate-900 text-slate-900'
                    : 'border border-slate-300 text-slate-500'
              }`}>
                {step.label}
              </div>
              {i < steps.length - 1 && <div className="mx-2 flex h-4 items-center"><span className="w-full h-0.5 bg-slate-300" /></div>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

type BadgeProps = { children: React.ReactNode; variant?: 'success' | 'warning' | 'info' | 'default'; className?: string };

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  const variants: Record<string, string> = {
    default: 'border border-slate-300 text-slate-700',
    success: 'border border-emerald-900/30 text-emerald-900',
    warning: 'border border-amber-900/30 text-amber-900',
    info: 'border border-slate-900/30 text-slate-900',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
