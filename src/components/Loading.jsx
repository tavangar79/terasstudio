import { Loader2 } from 'lucide-react';

export default function Loading({ full }) {
  return (
    <div className={full ? 'flex min-h-svh items-center justify-center' : 'flex justify-center py-16'} role="status" aria-label="در حال بارگذاری">
      <Loader2 className="size-7 animate-spin text-muted-foreground" />
    </div>
  );
}
