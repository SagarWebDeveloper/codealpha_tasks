import { ChevronLeft, ChevronRight } from 'lucide-react';
import cn from '../../utils/cn';

export default function Pagination({ page = 1, pages = 1, onChange }) {
  if (pages <= 1) return null;

  const pageNumbers = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  for (let i = start; i <= end; i += 1) pageNumbers.push(i);

  const baseBtn =
    'grid h-9 min-w-9 place-items-center rounded-lg border text-sm font-medium transition disabled:opacity-50';

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={cn(baseBtn, 'border-slate-200 bg-white px-2 text-slate-600 hover:bg-slate-50')}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      {start > 1 && <span className="px-1 text-slate-400">…</span>}

      {pageNumbers.map((number) => (
        <button
          key={number}
          type="button"
          onClick={() => onChange(number)}
          aria-current={number === page ? 'page' : undefined}
          className={cn(
            baseBtn,
            number === page
              ? 'border-brand-600 bg-brand-600 text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          )}
        >
          {number}
        </button>
      ))}

      {end < pages && <span className="px-1 text-slate-400">…</span>}

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        className={cn(baseBtn, 'border-slate-200 bg-white px-2 text-slate-600 hover:bg-slate-50')}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
