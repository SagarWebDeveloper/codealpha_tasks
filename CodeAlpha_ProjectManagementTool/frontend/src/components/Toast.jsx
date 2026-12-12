import { Alert, CheckCircle, Sparkles, X } from './Icons';
import { cn } from '../utils/format';

const VARIANTS = {
  success: {
    wrap: 'border-emerald-200 bg-white dark:border-emerald-500/30 dark:bg-slate-900',
    icon: 'text-emerald-500',
    Icon: CheckCircle,
  },
  error: {
    wrap: 'border-rose-200 bg-white dark:border-rose-500/30 dark:bg-slate-900',
    icon: 'text-rose-500',
    Icon: Alert,
  },
  warning: {
    wrap: 'border-amber-200 bg-white dark:border-amber-500/30 dark:bg-slate-900',
    icon: 'text-amber-500',
    Icon: Alert,
  },
  info: {
    wrap: 'border-indigo-200 bg-white dark:border-indigo-500/30 dark:bg-slate-900',
    icon: 'text-indigo-500',
    Icon: Sparkles,
  },
};

export default function Toast({ toast, onClose }) {
  const variant = VARIANTS[toast.type] || VARIANTS.info;
  const { Icon } = variant;

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto flex w-80 items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-slate-900/5 animate-slide-in dark:shadow-black/30',
        variant.wrap
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', variant.icon)} />
      <p className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
