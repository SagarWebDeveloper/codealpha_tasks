import { cn, colorFromString, initials } from '../utils/format';

const SIZES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 text-2xl',
};

export default function Avatar({ user, size = 'md', className = '', ring = false }) {
  const label = user?.name || user?.username || '?';
  const classes = cn(
    'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white',
    SIZES[size] || SIZES.md,
    ring && 'ring-2 ring-white dark:ring-slate-900',
    className
  );

  if (user?.avatarUrl) {
    return <img src={user.avatarUrl} alt={label} title={label} className={cn(classes, 'object-cover')} />;
  }

  return (
    <span
      className={cn(classes, colorFromString(user?.username || label))}
      title={label}
      aria-label={label}
    >
      {initials(user?.name, user?.username)}
    </span>
  );
}
