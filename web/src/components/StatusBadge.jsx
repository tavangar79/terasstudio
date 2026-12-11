import { cn } from '@/lib/utils';
import { STATUS } from '@/utils';

// Colored label for a reservation status: <StatusBadge status="APPROVED" />
export default function StatusBadge({ status, className }) {
  const s = STATUS[status] || { label: status, className: 'bg-muted text-muted-foreground' };
  return (
    <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap', s.className, className)}>
      {s.label}
    </span>
  );
}
