import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const duration = 650;
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{display.toLocaleString()}</>;
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...rest }) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/35 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100';
  const variants = {
    primary: 'bg-[#14532D] text-white shadow-sm hover:bg-[#0f3f22] hover:shadow',
    secondary: 'bg-[#16A34A] text-white shadow-sm hover:bg-[#15803d] hover:shadow',
    outline: 'border border-slate-300 bg-white text-[#0F172A] shadow-xs hover:border-slate-400 hover:bg-slate-50',
    danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm sm:text-base',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}> = ({ children, className = '', interactive = false }) => (
  <div
    className={`rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
      interactive ? 'transition-all duration-150 hover:border-emerald-300 hover:shadow-[0_6px_20px_rgba(20,83,45,0.07)]' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'green' | 'amber' | 'red' | 'slate' | 'blue';
  className?: string;
}> = ({ children, tone = 'slate', className = '' }) => {
  const tones = {
    green: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
    red: 'bg-red-50 text-red-700 border-red-200/80',
    slate: 'bg-slate-100 text-slate-700 border-slate-200/80',
    blue: 'bg-sky-50 text-sky-800 border-sky-200/80',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toUpperCase();
  const map: Record<string, 'green' | 'amber' | 'red' | 'slate' | 'blue'> = {
    COMPLETED: 'green',
    VERIFIED: 'green',
    APPROVED: 'green',
    ACCEPTED: 'blue',
    IN_PROGRESS: 'blue',
    COMPLETION_REVIEW: 'amber',
    OFFERED: 'amber',
    REQUESTED: 'slate',
    MATCHING: 'slate',
    PENDING: 'amber',
    DRAFT_PENDING_REVIEW: 'amber',
    OPEN: 'amber',
    UNDER_REVIEW: 'blue',
    INVESTIGATING: 'blue',
    RESOLVED: 'green',
    CLOSED: 'slate',
    DISPUTED: 'red',
    CANCELLED: 'red',
    REJECTED: 'red',
  };
  const dotColors = {
    green: 'bg-emerald-500',
    amber: 'bg-amber-500',
    red: 'bg-red-500',
    slate: 'bg-slate-400',
    blue: 'bg-sky-500',
  };
  const tone = map[s] || 'slate';
  return (
    <Badge tone={tone}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotColors[tone]}`} />
      {s.replace(/_/g, ' ')}
    </Badge>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  hint?: string;
  accent?: 'forest' | 'emerald' | 'amber' | 'red';
}> = ({ label, value, icon, hint, accent = 'forest' }) => {
  const accents = {
    forest: 'bg-emerald-50 text-[#14532D] ring-1 ring-emerald-200/70',
    emerald: 'bg-green-50 text-[#16A34A] ring-1 ring-green-200/70',
    amber: 'bg-amber-50 text-[#B45309] ring-1 ring-amber-200/70',
    red: 'bg-red-50 text-red-600 ring-1 ring-red-200/70',
  };
  return (
    <Card className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="tabular-nums mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
          {typeof value === 'number' && Number.isFinite(value) ? <AnimatedNumber value={value} /> : value}
        </p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      <div className={`shrink-0 rounded-xl p-2.5 ${accents[accent]}`}>{icon}</div>
    </Card>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 border-b border-[#E7E5E4] pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 max-w-2xl text-sm text-[#57534E]">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const AlertBanner: React.FC<{
  tone?: 'info' | 'warning' | 'success' | 'error';
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'info', children, className = '' }) => {
  const styles = {
    info: 'bg-sky-50/80 border-sky-200 text-sky-900',
    warning: 'bg-amber-50/80 border-amber-200 text-amber-900',
    success: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
    error: 'bg-red-50/80 border-red-200 text-red-900',
  };
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[tone]} ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="leading-relaxed">{children}</div>
    </div>
  );
};

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading data...' }) => (
  <div className="space-y-4 py-4" aria-live="polite" aria-label={label}>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="h-3 w-24 animate-pulse rounded bg-stone-200" />
          <div className="mt-3 h-7 w-16 animate-pulse rounded bg-stone-200/90" />
          <div className="mt-2 h-2.5 w-32 animate-pulse rounded bg-stone-100" />
        </div>
      ))}
    </div>
    <div className="flex items-center justify-center gap-2 pt-2 text-xs text-slate-400">
      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532D]" />
      <span>{label}</span>
    </div>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <Card className="py-12 text-center">
    <h3 className="text-base font-semibold text-[#0F172A]">{title}</h3>
    <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </Card>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display text-lg font-semibold text-[#1C1917]">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
