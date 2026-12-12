import { Minus, Plus } from 'lucide-react';
import cn from '../../utils/cn';

export default function QuantityInput({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  className,
}) {
  const set = (next) => {
    if (next < min || next > max) return;
    onChange(next);
  };

  return (
    <div className={cn('inline-flex items-center rounded-xl border border-slate-200 bg-white', className)}>
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={disabled || value <= min}
        className="grid h-10 w-10 place-items-center text-slate-500 hover:text-slate-900 disabled:opacity-40"
        aria-label="Decrease quantity"
      >
        <Minus size={16} />
      </button>
      <span className="w-10 text-center text-sm font-semibold text-slate-900">{value}</span>
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={disabled || value >= max}
        className="grid h-10 w-10 place-items-center text-slate-500 hover:text-slate-900 disabled:opacity-40"
        aria-label="Increase quantity"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
