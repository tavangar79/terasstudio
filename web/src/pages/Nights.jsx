// The event nights: keyword, date, price, capacity, description text.
import { useEffect, useState } from 'react';
import { CalendarDays, Loader2, Pencil, Plus, Users as UsersIcon, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PageHeader from '@/components/PageHeader';
import Field from '@/components/Field';
import Loading from '@/components/Loading';
import { api } from '@/api';
import { faDate, faNum, toman } from '@/utils';

// Date -> "2026-12-20T20:00" (format of <input type="datetime-local">, in the browser's time zone)
const toInput = (d) => {
  const date = new Date(d);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const EMPTY = { title: '', keyword: '', date: '', pricePerPerson: 1200000, capacity: 100, description: '', active: true };

export default function Nights() {
  const [nights, setNights] = useState(null);
  const [editing, setEditing] = useState(null); // null = closed, {...} = form values

  const load = () => api.get('/api/nights').then(setNights);
  useEffect(() => {
    load();
  }, []);

  if (!nights) return <Loading />;

  return (
    <>
      <PageHeader
        title="شب‌ها"
        description="هر شب یک کلمه کلیدی دارد که مشتری در دایرکت می‌فرستد."
        actions={
          <Button onClick={() => setEditing({ ...EMPTY })}>
            <Plus aria-hidden="true" />
            شب جدید
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {nights.map((n) => (
          <article key={n._id} className="rounded-xl border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold">{n.title}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${n.active ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground'}`}>
                    {n.active ? 'فعال' : 'غیرفعال'}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  {faDate(n.date)}
                </p>
              </div>
              <Button variant="outline" size="icon" onClick={() => setEditing({ ...n, date: toInput(n.date) })} aria-label={`ویرایش ${n.title}`}>
                <Pencil />
              </Button>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-muted/60 p-3">
                <dt className="text-xs text-muted-foreground">کلمه کلیدی</dt>
                <dd dir="ltr" className="mt-1 text-right font-mono font-bold text-primary">
                  {n.keyword}
                </dd>
              </div>
              <div className="rounded-lg bg-muted/60 p-3">
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Wallet className="size-3.5" aria-hidden="true" /> هر نفر
                </dt>
                <dd className="tabular mt-1 font-bold">{toman(n.pricePerPerson)}</dd>
              </div>
              <div className="rounded-lg bg-muted/60 p-3">
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <UsersIcon className="size-3.5" aria-hidden="true" /> ظرفیت
                </dt>
                <dd className="tabular mt-1 font-bold">{faNum(n.capacity)} نفر</dd>
              </div>
            </dl>

            {n.description && <p className="mt-4 line-clamp-3 text-sm whitespace-pre-line text-muted-foreground">{n.description}</p>}
          </article>
        ))}
      </div>

      <NightDialog value={editing} onClose={() => setEditing(null)} onSaved={load} />
    </>
  );
}

function NightDialog({ value, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (value) setForm(value);
  }, [value]);

  const set = (key) => (e) => setForm({ ...form, [key]: e?.target ? e.target.value : e });
  const valid = form.title && form.keyword && form.date && form.pricePerPerson > 0 && form.capacity > 0;

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const body = {
      ...form,
      pricePerPerson: Number(form.pricePerPerson),
      capacity: Number(form.capacity),
      date: new Date(form.date).toISOString(),
    };
    try {
      if (form._id) await api.put(`/api/nights/${form._id}`, body);
      else await api.post('/api/nights', body);
      toast.success('ذخیره شد');
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{form._id ? 'ویرایش شب' : 'شب جدید'}</DialogTitle>
          <DialogDescription>تغییرات بلافاصله روی ربات اعمال می‌شود.</DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="space-y-4">
          <Field id="title" label="عنوان">
            <Input id="title" value={form.title} onChange={set('title')} placeholder="شب اول یلدا" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="keyword" label="کلمه کلیدی" hint="مشتری این کلمه را در دایرکت می‌فرستد">
              <Input id="keyword" dir="ltr" value={form.keyword} onChange={set('keyword')} placeholder="yalda1" required />
            </Field>
            <Field id="date" label="تاریخ و ساعت شروع">
              <Input id="date" type="datetime-local" dir="ltr" value={form.date} onChange={set('date')} required />
            </Field>
            <Field id="price" label="قیمت هر نفر (تومان)" hint={form.pricePerPerson ? `${toman(form.pricePerPerson)} تومان` : ''}>
              <Input id="price" type="number" inputMode="numeric" min={0} step={50000} dir="ltr" value={form.pricePerPerson} onChange={set('pricePerPerson')} required />
            </Field>
            <Field id="capacity" label="ظرفیت (نفر)">
              <Input id="capacity" type="number" inputMode="numeric" min={1} dir="ltr" value={form.capacity} onChange={set('capacity')} required />
            </Field>
          </div>
          <Field id="description" label="توضیحات رویداد" hint="در مرحله ۳ برای مشتری ارسال می‌شود">
            <Textarea id="description" rows={5} value={form.description} onChange={set('description')} />
          </Field>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="active">فعال</Label>
              <p className="text-xs text-muted-foreground">اگر غیرفعال باشد، ربات به این کلمه جواب نمی‌دهد.</p>
            </div>
            <Switch id="active" checked={form.active} onCheckedChange={set('active')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              انصراف
            </Button>
            <Button type="submit" disabled={!valid || saving}>
              {saving && <Loader2 className="animate-spin" />}
              ذخیره
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
