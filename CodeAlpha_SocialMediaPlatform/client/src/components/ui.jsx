import { forwardRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { cn } from '../utils/format.js';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/25 hover:brightness-110 active:brightness-95',
  secondary:
    'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15',
  ghost:
    'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10',
  outline:
    'border border-slate-200 bg-transparent text-slate-700 hover:border-brand-300 hover:text-brand-600 dark:border-white/15 dark:text-slate-200 dark:hover:border-brand-500/40 dark:hover:text-brand-300',
  danger:
    'bg-rose-500 text-white shadow-lg shadow-rose-500/25 hover:bg-rose-600',
  'danger-soft':
    'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20',
};

const SIZES = {
  xs: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
  sm: 'h-9 gap-2 rounded-xl px-3.5 text-sm',
  md: 'h-11 gap-2 rounded-xl px-5 text-sm',
  lg: 'h-12 gap-2 rounded-2xl px-6 text-base',
};

export const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      className = '',
      disabled,
      type = 'button',
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

export const IconButton = forwardRef(
  ({ children, label, className = '', size = 'md', ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white',
        size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-10 w-10',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  ),
);
IconButton.displayName = 'IconButton';

export const Input = forwardRef(
  ({ label, error, hint, icon: Icon, className = '', inputClassName = '', ...props }, ref) => (
    <div className={className}>
      {label ? <label className="label">{label}</label> : null}
      <div className="relative">
        {Icon ? (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        ) : null}
        <input
          ref={ref}
          className={cn(
            'input-field',
            Icon && 'pl-10',
            error && 'border-rose-400 focus:border-rose-400 focus:ring-rose-500/10',
            inputClassName,
          )}
          {...props}
        />
      </div>
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
    </div>
  ),
);
Input.displayName = 'Input';

export const Textarea = forwardRef(
  ({ label, error, hint, className = '', textareaClassName = '', ...props }, ref) => (
    <div className={className}>
      {label ? <label className="label">{label}</label> : null}
      <textarea
        ref={ref}
        className={cn(
          'input-field min-h-[110px] resize-none',
          error && 'border-rose-400 focus:border-rose-400 focus:ring-rose-500/10',
          textareaClassName,
        )}
        {...props}
      />
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
    </div>
  ),
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef(({ className = '', children, ...props }, ref) => (
  <select ref={ref} className={cn('input-field cursor-pointer', className)} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

export const Spinner = ({ className = 'h-5 w-5' }) => (
  <Loader2 className={cn('animate-spin text-brand-500', className)} />
);

export const Skeleton = ({ className = '' }) => (
  <div className={cn('relative overflow-hidden rounded-lg bg-slate-200/80 dark:bg-white/10', className)}>
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/10" />
  </div>
);

export const PostSkeleton = () => (
  <div className="card space-y-4 p-5">
    <div className="flex items-center gap-3">
      <Skeleton className="h-11 w-11 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
    <div className="space-y-2">
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
    </div>
    <Skeleton className="h-56 w-full rounded-xl" />
    <div className="flex gap-6">
      <Skeleton className="h-4 w-14" />
      <Skeleton className="h-4 w-14" />
      <Skeleton className="h-4 w-14" />
    </div>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action, className = '' }) => (
  <div
    className={cn(
      'card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center',
      className,
    )}
  >
    {Icon ? (
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
        <Icon className="h-7 w-7" />
      </div>
    ) : null}
    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
    {description ? (
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
    ) : null}
    {action ? <div className="mt-2">{action}</div> : null}
  </div>
);

export const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    default: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
    brand: 'bg-brand-500/10 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    danger: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
};

export const Toggle = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</p>
      {description ? <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full transition',
        checked ? 'bg-brand-500' : 'bg-slate-300 dark:bg-white/15',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5',
        )}
      />
    </button>
  </div>
);

export const Modal = ({ open, onClose, title, description, children, footer, size = 'md' }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative w-full animate-scale-in rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900 sm:rounded-3xl',
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-white/10">
          <div>
            {title ? (
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
            ) : null}
          </div>
          <IconButton label="Close" size="sm" onClick={onClose} className="-mr-1">
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-4 dark:border-white/10">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
};
