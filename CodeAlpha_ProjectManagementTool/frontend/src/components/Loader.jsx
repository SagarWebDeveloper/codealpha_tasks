import { cn } from '../utils/format';

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={cn('animate-spin text-indigo-600', className)} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.37 0 0 5.37 0 12h4zm2 5.29A8 8 0 0 1 4 12H0c0 3.04 1.14 5.82 3 7.94l3-2.65z"
      />
    </svg>
  );
}

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
      <Spinner className="h-8 w-8" />
      <p className="text-sm font-medium">{label}…</p>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={cn('skeleton', className)} />;
}

export default Spinner;
