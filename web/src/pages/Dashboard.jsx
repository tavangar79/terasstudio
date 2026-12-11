// For each night: seats (sold / held / free), arrivals, and how many customers are at each step.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Armchair, CalendarDays, Clock, DoorOpen, Ticket } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import Loading from '@/components/Loading';
import { api } from '@/api';
import { STATUS, faDate, faNum } from '@/utils';

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const load = () => api.get('/api/stats').then(setStats);
    load();
    const timer = setInterval(load, 15000); // refresh every 15 seconds
    return () => clearInterval(timer);
  }, []);

  if (!stats) return <Loading />;

  return (
    <>
      <PageHeader title="داشبورد" description="وضعیت فروش و ورود هر شب (هر ۱۵ ثانیه به‌روز می‌شود)" />
      <div className="space-y-8">
        {stats.map((s) => (
          <NightSection key={s.night._id} {...s} />
        ))}
      </div>
    </>
  );
}

function NightSection({ night, byStatus, sold, held, free, arrived }) {
  const pct = (n) => Math.min(100, Math.round((n / night.capacity) * 100));

  return (
    <section aria-labelledby={`n-${night._id}`}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={`n-${night._id}`} className="text-lg font-bold">
          {night.title}
        </h2>
        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <CalendarDays className="size-4" aria-hidden="true" />
          {faDate(night.date)}
        </span>
        <span dir="ltr" className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs">
          {night.keyword}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="فروخته شده" value={sold} hint="نفر (تأیید شده)" icon={Ticket} tone="success" />
        <StatCard title="رزرو موقت" value={held} hint="منتظر رسید یا بررسی" icon={Clock} tone="warning" />
        <StatCard title="جای خالی" value={free} hint={`از ظرفیت ${faNum(night.capacity)} نفر`} icon={Armchair} tone="default" />
        <StatCard title="وارد شده" value={arrived} hint={sold ? `${faNum(Math.round((arrived / sold) * 100))}٪ از مهمان‌ها` : '—'} icon={DoorOpen} tone="primary" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-5">
        {/* Capacity bar */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>ظرفیت</CardTitle>
            <CardDescription className="tabular">
              {faNum(sold + held)} از {faNum(night.capacity)} نفر ({faNum(pct(sold + held))}٪)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-4 overflow-hidden rounded-full bg-muted" role="img" aria-label={`فروخته ${sold}، موقت ${held}، خالی ${free}`}>
              <div className="bg-success transition-all" style={{ width: `${pct(sold)}%` }} />
              <div className="bg-amber-400 transition-all" style={{ width: `${pct(held)}%` }} />
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              <Legend color="bg-success" label="فروخته شده" value={sold} />
              <Legend color="bg-amber-400" label="رزرو موقت" value={held} />
              <Legend color="bg-muted border" label="خالی" value={free} />
            </ul>
          </CardContent>
        </Card>

        {/* Funnel: how many reservations are at each step */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>مراحل رزرو</CardTitle>
            <CardDescription>روی هر مرحله بزنید تا لیست آن را ببینید.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {Object.keys(STATUS).map((key) => (
                <li key={key}>
                  <Link
                    to={`/reservations?night=${night._id}&status=${key}`}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-md px-2 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <StatusBadge status={key} />
                    <span className="tabular text-sm text-muted-foreground">
                      <b className="text-foreground">{faNum(byStatus[key].reservations)}</b> رزرو · {faNum(byStatus[key].people)} نفر
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function Legend({ color, label, value }) {
  return (
    <li className="flex items-center justify-between">
      <span className="flex items-center gap-2">
        <span className={`size-3 rounded-sm ${color}`} aria-hidden="true" />
        {label}
      </span>
      <span className="tabular font-medium">{faNum(value)} نفر</span>
    </li>
  );
}
