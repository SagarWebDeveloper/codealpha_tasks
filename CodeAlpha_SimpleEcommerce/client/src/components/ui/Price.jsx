import { formatCurrency } from '../../utils/formatCurrency';
import cn from '../../utils/cn';

const sizes = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
  xl: 'text-2xl',
};

export default function Price({ price = 0, discountPrice = 0, size = 'md', className }) {
  const hasDiscount = discountPrice > 0 && discountPrice < price;
  const final = hasDiscount ? discountPrice : price;
  const percent = hasDiscount ? Math.round(((price - discountPrice) / price) * 100) : 0;

  return (
    <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span className={cn('font-bold text-slate-900', sizes[size])}>{formatCurrency(final)}</span>
      {hasDiscount && (
        <span className="text-sm text-slate-400 line-through">{formatCurrency(price)}</span>
      )}
      {hasDiscount && <span className="text-xs font-semibold text-rose-600">{percent}% off</span>}
    </div>
  );
}
