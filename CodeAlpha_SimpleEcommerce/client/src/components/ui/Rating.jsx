import { Star } from 'lucide-react';
import cn from '../../utils/cn';

export default function Rating({ value = 0, count, size = 16, className, showValue = false }) {
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={
              star <= Math.round(value)
                ? 'fill-accent-400 text-accent-400'
                : 'text-slate-300'
            }
          />
        ))}
      </div>
      {showValue && (
        <span className="text-xs font-medium text-slate-600">{Number(value).toFixed(1)}</span>
      )}
      {typeof count === 'number' && <span className="text-xs text-slate-400">({count})</span>}
    </div>
  );
}
