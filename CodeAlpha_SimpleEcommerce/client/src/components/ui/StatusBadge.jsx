import cn from '../../utils/cn';
import { ORDER_STATUS_STYLES } from '../../utils/constants';

export default function StatusBadge({ status, className }) {
  const style = ORDER_STATUS_STYLES[status] || 'border-slate-200 bg-slate-50 text-slate-600';
  return <span className={cn('badge border', style, className)}>{status}</span>;
}
