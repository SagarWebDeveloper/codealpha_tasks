import { Link } from 'react-router-dom';
import { Globe2 } from 'lucide-react';
import { cn } from '../utils/format.js';

export const Logo = ({ size = 'md', showText = true, to = '/', className = '' }) => {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-xl', icon: 'h-4 w-4', text: 'text-base' },
    md: { box: 'h-10 w-10 rounded-2xl', icon: 'h-5 w-5', text: 'text-lg' },
    lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6', text: 'text-2xl' },
  };
  const current = sizes[size] || sizes.md;

  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid place-items-center bg-gradient-to-br from-brand-500 via-indigo-500 to-accent-500 text-white shadow-lg shadow-brand-500/30',
          current.box,
        )}
      >
        <Globe2 className={current.icon} />
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent-400 ring-2 ring-white dark:ring-slate-950" />
      </span>
      {showText ? (
        <span className={cn('font-display font-bold tracking-tight text-slate-900 dark:text-white', current.text)}>
          Connect<span className="text-gradient">Sphere</span>
        </span>
      ) : null}
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} aria-label="ConnectSphere home">
      {content}
    </Link>
  );
};

export default Logo;
