// Card number, limits, and all texts the bot sends.
import { useEffect, useState } from 'react';
import { Loader2, RotateCcw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import PageHeader from '@/components/PageHeader';
import Field from '@/components/Field';
import Loading from '@/components/Loading';
import { api } from '@/api';

// Bot texts grouped by step. vars = the {values} the text can use.
const TEXT_GROUPS = [
  {
    title: 'فالو',
    items: [
      { key: 'notFollowing', label: 'کاربر فالو نکرده (همراه دکمه)' },
      { key: 'stillNotFollowing', label: 'بعد از زدن دکمه هنوز فالو نکرده' },
      { key: 'followButton', label: 'متن دکمه فالو' },
    ],
  },
  {
    title: 'نام و تعداد',
    items: [
      { key: 'askName', label: 'پرسیدن نام' },
      { key: 'badName', label: 'نام نامعتبر' },
      { key: 'askCount', label: 'پرسیدن تعداد نفرات', vars: ['name'] },
      { key: 'badCount', label: 'عدد نامعتبر', vars: ['max'] },
      { key: 'notEnoughSeats', label: 'ظرفیت کافی نیست', vars: ['night', 'left'] },
      { key: 'nightFull', label: 'ظرفیت تکمیل شده', vars: ['night'] },
    ],
  },
  {
    title: 'پرداخت',
    items: [
      { key: 'payment', label: 'مبلغ و شماره کارت', vars: ['count', 'price', 'total', 'card', 'owner', 'hours'] },
      { key: 'askReceiptImage', label: 'مشتری به جای عکس رسید متن فرستاده' },
      { key: 'receiptReceived', label: 'رسید دریافت شد', vars: ['code'] },
      { key: 'expired', label: 'تمام شدن مهلت رسید', vars: ['code', 'keyword'] },
    ],
  },
  {
    title: 'نتیجه',
    items: [
      { key: 'approved', label: 'تأیید رزرو (همراه QR)', vars: ['night', 'name', 'count', 'code'] },
      { key: 'rejected', label: 'رد رسید', vars: ['reason', 'keyword'] },
    ],
  },
];

export default function Settings() {
  const [form, setForm] = useState(null);
  const [defaults, setDefaults] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/settings').then(({ defaultTexts, ...s }) => {
      setDefaults(defaultTexts);
      setForm(s);
    });
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setText = (key, value) => setForm({ ...form, texts: { ...form.texts, [key]: value } });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/settings', form);
      toast.success('تنظیمات ذخیره شد');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!form) return <Loading />;

  return (
    <form onSubmit={save}>
      <PageHeader
        title="تنظیمات ربات"
        description="شماره کارت، محدودیت‌ها و متن پیام‌هایی که ربات می‌فرستد."
        actions={
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save aria-hidden="true" />}
            ذخیره تغییرات
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>پرداخت و محدودیت‌ها</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field id="cardNumber" label="شماره کارت">
              <Input id="cardNumber" dir="ltr" className="text-right font-mono" value={form.cardNumber} onChange={set('cardNumber')} required />
            </Field>
            <Field id="cardOwner" label="به نام">
              <Input id="cardOwner" value={form.cardOwner} onChange={set('cardOwner')} />
            </Field>
            <Field id="maxPeople" label="حداکثر نفرات در هر رزرو">
              <Input id="maxPeople" type="number" min={1} dir="ltr" value={form.maxPeople} onChange={set('maxPeople')} />
            </Field>
            <Field id="holdHours" label="مهلت ارسال رسید (ساعت)" hint="بعد از این مدت، جای رزرو آزاد می‌شود.">
              <Input id="holdHours" type="number" min={1} dir="ltr" value={form.holdHours} onChange={set('holdHours')} />
            </Field>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>متن پیام‌های ربات</CardTitle>
            <CardDescription>
              مقادیر داخل {'{ }'} موقع ارسال با مقدار واقعی جایگزین می‌شوند. مثلاً {'{name}'} ← نام مشتری.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={TEXT_GROUPS[0].title}>
              <TabsList className="mb-4 flex-wrap">
                {TEXT_GROUPS.map((g) => (
                  <TabsTrigger key={g.title} value={g.title}>
                    {g.title}
                  </TabsTrigger>
                ))}
              </TabsList>
              {TEXT_GROUPS.map((g) => (
                <TabsContent key={g.title} value={g.title} className="space-y-5">
                  {g.items.map(({ key, label, vars }) => {
                    const changed = form.texts[key] !== defaults[key];
                    return (
                      <div key={key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={`t-${key}`}>{label}</Label>
                          {changed && (
                            <Button type="button" variant="ghost" size="sm" onClick={() => setText(key, defaults[key])}>
                              <RotateCcw aria-hidden="true" />
                              متن پیش‌فرض
                            </Button>
                          )}
                        </div>
                        <Textarea id={`t-${key}`} value={form.texts[key]} onChange={(e) => setText(key, e.target.value)} className="min-h-20" />
                        {vars && (
                          <div className="flex flex-wrap gap-1.5" aria-label="مقادیر قابل استفاده">
                            {vars.map((v) => (
                              <code key={v} dir="ltr" className="rounded bg-muted px-1.5 py-0.5 text-xs">
                                {`{${v}}`}
                              </code>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
