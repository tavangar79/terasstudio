// The page the QR code opens: /t/<token>
// - Customer (not logged in): read-only "your reservation" card
// - Door staff / admin: check-in panel (how many people are entering now)
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { AlertTriangle, CalendarDays, CheckCircle2, Loader2, Minus, Plus, ScanLine, Undo2, Users, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import Loading from '@/components/Loading';
import ConfirmButton from '@/components/ConfirmButton';
import { cn } from '@/lib/utils';
import { api } from '@/api';
import { STATUS, faDate, faNum, faTime } from '@/utils';

export default function Ticket() {
  const { token } = useParams();
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState(false);

  const load = () =>
    api
      .get(`/api/tickets/${token}`)
      .then(setTicket)
      .catch(() => setError(true));

  useEffect(() => {
    load();
  }, [token]);

  if (error)
    return (
      <Shell>
        <Banner tone="danger" icon={XCircle} title="بلیط نامعتبر است" text="این QR در سیستم ما وجود ندارد." />
      </Shell>
    );
  if (!ticket) return <Loading full />;

  return <Shell staff={ticket.isStaff}>{ticket.isStaff ? <StaffView ticket={ticket} token={token} reload={load} /> : <CustomerView ticket={ticket} />}</Shell>;
}

// Page frame: brand on top, centered column (phone width)
function Shell({ staff, children }) {
  return (
    <div className="min-h-svh bg-background">
      <header className="flex h-14 items-center justify-between bg-sidebar px-4">
        <span dir="ltr" className="font-bold text-white">
          terasstudio
        </span>
        {staff && (
          <Button asChild size="sm" variant="ghost" className="text-white hover:bg-sidebar-accent hover:text-white">
            <Link to="/door/scan">
              <ScanLine aria-hidden="true" />
              اسکن بعدی
            </Link>
          </Button>
        )}
      </header>
      <main className="mx-auto max-w-md space-y-4 p-4">{children}</main>
    </div>
  );
}

const BANNER = {
  success: 'bg-success-soft text-green-900 border-green-200',
  warning: 'bg-warning-soft text-amber-900 border-amber-200',
  danger: 'bg-danger-soft text-red-900 border-red-200',
};

function Banner({ tone, icon: Icon, title, text }) {
  return (
    <div role={tone === 'success' ? 'status' : 'alert'} className={cn('flex gap-3 rounded-xl border p-4', BANNER[tone])}>
      <Icon className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-bold">{title}</p>
        {text && <p className="mt-0.5 text-sm">{text}</p>}
      </div>
    </div>
  );
}

// ---------- What the customer sees ----------
function CustomerView({ ticket }) {
  const ok = ticket.status === 'APPROVED';
  return (
    <>
      <Banner
        tone={ok ? 'success' : 'warning'}
        icon={ok ? CheckCircle2 : AlertTriangle}
        title={ok ? 'بلیط شما معتبر است' : 'این رزرو فعال نیست'}
        text={ok ? 'این QR را هنگام ورود به همکاران ما نشان دهید.' : undefined}
      />
      <div className="rounded-xl border bg-card p-5">
        <p className="text-xl font-bold">{ticket.name}</p>
        <p className="mt-1 text-muted-foreground">{ticket.night.title}</p>
        <dl className="mt-4 space-y-3 text-sm">
          <Row icon={CalendarDays} label="زمان" value={faDate(ticket.night.date)} />
          <Row icon={Users} label="تعداد" value={`${faNum(ticket.peopleCount)} نفر`} />
          <Row label="کد رزرو" value={<span className="font-mono">{ticket.code}</span>} />
        </dl>
      </div>
    </>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted-foreground">
        {Icon && <Icon className="size-4" aria-hidden="true" />}
        {label}
      </dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

// ---------- What the door staff sees ----------
function StaffView({ ticket, token, reload }) {
  const [count, setCount] = useState(ticket.remaining);
  const [saving, setSaving] = useState(false);

  // When the ticket reloads, default the number to "everyone who is left"
  useEffect(() => setCount(ticket.remaining), [ticket.remaining]);

  const approved = ticket.status === 'APPROVED';
  const full = approved && ticket.remaining <= 0;
  const last = ticket.checkins[ticket.checkins.length - 1];

  async function checkIn() {
    setSaving(true);
    try {
      await api.post(`/api/tickets/${token}/checkin`, { count });
      toast.success(`ورود ${count} نفر ثبت شد`);
      navigator.vibrate?.(80);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
      reload();
    }
  }

  async function undo() {
    try {
      await api.post(`/api/tickets/${token}/undo`);
      toast.success('آخرین ورود حذف شد');
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  // Main status: red = stop, amber = partly arrived, green = can enter
  let banner;
  if (!approved) banner = <Banner tone="danger" icon={XCircle} title="اجازه ورود ندارد" text={`این رزرو تأیید نشده است (${STATUS[ticket.status]?.label}).`} />;
  else if (full)
    banner = (
      <Banner
        tone="danger"
        icon={XCircle}
        title="این بلیط قبلاً استفاده شده است"
        text={`همه ${faNum(ticket.peopleCount)} نفر وارد شده‌اند. آخرین ورود: ساعت ${faTime(last?.at)} توسط ${last?.by}`}
      />
    );
  else if (ticket.arrivedCount > 0)
    banner = <Banner tone="warning" icon={Users} title={`${faNum(ticket.remaining)} نفر دیگر می‌توانند وارد شوند`} text={`${faNum(ticket.arrivedCount)} نفر از این گروه قبلاً وارد شده‌اند.`} />;
  else banner = <Banner tone="success" icon={CheckCircle2} title="بلیط معتبر است" text="هنوز کسی از این گروه وارد نشده." />;

  return (
    <>
      {banner}

      {approved && !ticket.isRightNight && (
        <Banner tone="warning" icon={AlertTriangle} title="توجه: این بلیط برای امشب نیست!" text={`${ticket.night.title} — ${faDate(ticket.night.date)}`} />
      )}

      {/* Who */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xl font-bold">{ticket.name}</p>
            <p dir="ltr" className="truncate text-right text-sm text-muted-foreground">
              {ticket.username ? `@${ticket.username}` : ticket.igUserId}
            </p>
          </div>
          <span className="shrink-0 rounded-md bg-muted px-2 py-1 font-mono text-xs">{ticket.code}</span>
        </div>

        {/* Big numbers */}
        <div className="mt-4 grid grid-cols-3 divide-x divide-x-reverse rounded-lg bg-muted/60 py-3 text-center">
          <Count label="رزرو شده" value={ticket.peopleCount} />
          <Count label="وارد شده" value={ticket.arrivedCount} className="text-success" />
          <Count label="باقی‌مانده" value={ticket.remaining} className={ticket.remaining > 0 ? 'text-warning' : 'text-muted-foreground'} />
        </div>
      </div>

      {/* Check-in */}
      {approved && !full && (
        <div className="rounded-xl border bg-card p-4">
          <p id="count-label" className="mb-3 font-bold">
            چند نفر الان وارد می‌شوند؟
          </p>
          <div className="flex items-center gap-3" role="group" aria-labelledby="count-label">
            <Button variant="outline" className="size-14 rounded-xl" onClick={() => setCount(Math.max(1, count - 1))} disabled={count <= 1} aria-label="یکی کمتر">
              <Minus className="size-6" />
            </Button>
            <output className="tabular flex-1 text-center text-5xl font-bold" aria-live="polite">
              {faNum(count)}
            </output>
            <Button variant="outline" className="size-14 rounded-xl" onClick={() => setCount(Math.min(ticket.remaining, count + 1))} disabled={count >= ticket.remaining} aria-label="یکی بیشتر">
              <Plus className="size-6" />
            </Button>
          </div>
          <Button size="lg" className="mt-4 h-14 w-full text-lg" onClick={checkIn} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <CheckCircle2 className="size-5" aria-hidden="true" />}
            ثبت ورود {count} نفر
          </Button>
        </div>
      )}

      {/* History */}
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-bold">تاریخچه ورود</p>
          {ticket.role === 'admin' && ticket.checkins.length > 0 && (
            <ConfirmButton variant="ghost" size="sm" title="آخرین ورود حذف شود؟" description="فقط برای اصلاح اشتباه." confirmText="حذف" onConfirm={undo}>
              <Undo2 aria-hidden="true" />
              حذف آخرین ورود
            </ConfirmButton>
          )}
        </div>
        {ticket.checkins.length === 0 ? (
          <p className="text-sm text-muted-foreground">هنوز کسی وارد نشده است.</p>
        ) : (
          <ul className="divide-y text-sm">
            {ticket.checkins.map((c) => (
              <li key={c._id} className="flex items-center justify-between py-2.5">
                <span className="tabular">ساعت {faTime(c.at)}</span>
                <span className="font-medium">{c.count} نفر</span>
                <span className="text-muted-foreground">{c.by}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Count({ label, value, className }) {
  return (
    <div>
      <div className={cn('tabular text-4xl font-bold', className)}>{faNum(value)}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
