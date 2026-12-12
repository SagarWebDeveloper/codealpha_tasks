import { Loader2 } from 'lucide-react';
import cn from '../../utils/cn';

export default function Spinner({ className }) {
  return <Loader2 className={cn('h-6 w-6 animate-spin text-brand-600', className)} aria-label="Loading" />;
}
