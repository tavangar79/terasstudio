import { cn } from '@/lib/utils';
import { faNum } from '@/utils';

// One number with a title and an icon: <StatCard title="فروخته" value={76} icon={Ticket} tone="success" />
const TONES = {
  default: 'bg-muted text-foreground',
  primary: 'bg-red-50 text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
};

export default function StatCard({ title, value, hint, icon: Icon, tone = 'default' }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{title}</span>
        {Icon && (
          <span className={cn('flex size-8 items-center justify-center rounded-lg', TONES[tone])}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="tabular mt-2 text-2xl font-bold">{typeof value === 'number' ? faNum(value) : value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
