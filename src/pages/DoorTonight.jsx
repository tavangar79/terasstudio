// List of tonight's guests: who came, who didn't. Search by name if a QR doesn't work.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, DoorOpen, Search, UserCheck, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import EmptyState from '@/components/EmptyState';
import Loading from '@/components/Loading';
import { cn } from '@/lib/utils';
import { api } from '@/api';
import { faDate, faNum } from '@/utils';

export default function DoorTonight() {
  const [nightId, setNightId] = useState('');
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    const load = () =>
      api.get(`/api/door/tonight?${new URLSearchParams({ night: nightId, q })}`).then((d) => {
        setData(d);
        if (!nightId && d.night) setNightId(d.night._id);
      });
    load();
    const timer = setInterval(load, 10000); // refresh every 10 seconds
    return () => clearInterval(timer);
  }, [nightId, q]);

  if (!data) return <Loading />;
  if (!data.night) return <EmptyState title="هیچ شب فعالی وجود ندارد" />;

  const { totals } = data;
  const pct = totals.expected ? Math.round((totals.arrived / totals.expected) * 100) : 0;

  return (
    <>
      <PageHeader title="ورودی امشب" description="لیست هر ۱۰ ثانیه به‌روز می‌شود." />

      <Select value={nightId} onValueChange={setNightId}>
        <SelectTrigger className="mb-4 w-full sm:w-80" aria-label="انتخاب شب">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {data.nights.map((n) => (
            <SelectItem key={n._id} value={n._id}>
              {n.title} — {faDate(n.date)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="mb-3 grid grid-cols-3 gap-3">
        <StatCard title="مهمان‌ها" value={totals.expected} icon={Users} />
        <StatCard title="وارد شده" value={totals.arrived} icon={UserCheck} tone="success" />
        <StatCard title="نیامده" value={totals.expected - totals.arrived} icon={DoorOpen} tone="warning" />
      </div>
      <div className="mb-6">
        <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="درصد ورود">
          <div className="h-full bg-success transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="tabular mt-1 text-xs text-muted-foreground">{faNum(pct)}٪ از مهمان‌ها وارد شده‌اند</p>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          placeholder="جستجو: نام، آیدی اینستاگرام یا کد رزرو"
          aria-label="جستجوی مهمان"
          className="h-12 ps-10 text-base"
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {data.reservations.length === 0 ? (
        <EmptyState title="مهمانی پیدا نشد" />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {data.reservations.map((r) => {
            const done = r.arrivedCount >= r.peopleCount;
            const some = r.arrivedCount > 0 && !done;
            return (
              <li key={r._id}>
                <Link
                  to={`/t/${r.qrToken}`}
                  className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      <span dir="ltr">{r.username ? `@${r.username}` : ''}</span> · <span className="font-mono">{r.code}</span>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'tabular inline-flex h-8 min-w-14 items-center justify-center rounded-full px-3 text-sm font-bold',
                      done ? 'bg-success-soft text-success' : some ? 'bg-warning-soft text-warning' : 'bg-muted text-muted-foreground',
                    )}
                    aria-label={`${r.arrivedCount} از ${r.peopleCount} نفر وارد شده`}
                  >
                    {faNum(r.arrivedCount)}/{faNum(r.peopleCount)}
                  </span>
                  <ChevronLeft className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
