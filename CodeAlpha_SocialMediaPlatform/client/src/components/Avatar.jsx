import { useState } from 'react';
import { Link } from 'react-router-dom';
import { assetUrl } from '../services/api.js';
import { cn, gradientFor, initials } from '../utils/format.js';

const SIZES = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
  '2xl': 'h-28 w-28 text-3xl',
};

export const Avatar = ({
  user,
  size = 'md',
  className = '',
  ring = false,
  online,
  link = false,
}) => {
  const [broken, setBroken] = useState(false);
  const name = user?.name || user?.username || 'User';
  const url = user?.avatar?.url || user?.avatar;
  const classes = cn(
    'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br font-bold text-white',
    gradientFor(name),
    SIZES[size] || SIZES.md,
    ring && 'ring-2 ring-white ring-offset-2 ring-offset-brand-500 dark:ring-slate-900',
    className,
  );

  const content = (
    <span className={classes}>
      {url && !broken ? (
        <img
          src={assetUrl(url)}
          alt={name}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
      {online !== undefined ? (
        <span
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900',
            online ? 'bg-emerald-500' : 'bg-slate-400',
          )}
        />
      ) : null}
    </span>
  );

  if (link && user?.username) {
    return (
      <Link to={`/u/${user.username}`} className="shrink-0" aria-label={`View ${name}'s profile`}>
        {content}
      </Link>
    );
  }

  return content;
};

export default Avatar;
