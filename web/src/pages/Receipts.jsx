// Admin checks receipts here and approves (QR is sent) or rejects (reservation cancelled).
import { useEffect, useState } from 'react';
import { Check, Clock, ExternalLink, Loader2, X, ZoomIn } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import ConfirmButton from '@/components/ConfirmButton';
import Loading from '@/components/Loading';
import { api } from '@/api';
import { faDate, faNum } from '@/utils';

// Quick reasons the admin can click instead of typing
const QUICK_REASONS = ['مبلغ واریزی اشتباه است', 'رسید نامعتبر است', 'واریزی به حساب ما نرسیده است'];

export default function Receipts() {
  const [list, setList] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null); // reservation being rejected (opens the dialog)
  const [preview, setPreview] = useState(null); // reservation whose receipt is shown big

  const load = () => api.get('/api/reservations?status=PENDING_APPROVAL').then(setList);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000); // new receipts appear automatically
    return () => clearInterval(timer);
  }, []);

  async function approve(r) {
    setBusyId(r._id);
    try {
      await api.post(`/api/reservations/${r._id}/approve`);
      toast.success(`رزرو ${r.code} تأیید شد و QR برای مشتری ارسال شد`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!list) return <Loading />;

  return (
    <>
      <PageHeader title="رسیدها" description={list.length ? `${list.length} رسید منتظر بررسی است` : 'رسید جدیدی برای بررسی نیست'} />

      {list.length === 0 ? (
        <EmptyState title="همه رسیدها بررسی شده‌اند" description="رسیدهای جدید به صورت خودکار اینجا نمایش داده می‌شوند." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((r) => (
            <article key={r._id} className="flex flex-col overflow-hidden rounded-xl border bg-card">
              {/* Receipt image (click = bigger) */}
              {r.receiptFile ? (
                <button
                  type="button"
                  onClick={() => setPreview(r)}
                  className="group relative aspect-[4/3] overflow-hidden bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  aria-label={`نمایش بزرگ رسید ${r.code}`}
                >
                  <img src={`/api/files/${r.receiptFile}`} alt={`رسید ${r.code}`} loading="lazy" className="size-full object-cover object-top" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                    <ZoomIn className="size-8 text-white opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                  </span>
                </button>
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-muted p-4 text-center text-sm text-muted-foreground">
                  عکس ذخیره نشد
                  <a href={r.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline">
                    لینک اینستاگرام <ExternalLink className="size-3.5" />
                  </a>
                </div>
              )}

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-bold">{r.name}</h2>
                    <p dir="ltr" className="truncate text-right text-sm text-muted-foreground">
                      @{r.username || r.igUserId}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 font-mono text-xs">{r.code}</span>
                </div>

                <div className="rounded-lg bg-muted/60 p-3">
                  <div className="text-xs text-muted-foreground">{r.night?.title}</div>
                  <div className="tabular mt-1 text-sm">
                    {faNum(r.peopleCount)} نفر × {faNum(r.pricePerPerson)}
                  </div>
                  <div className="tabular mt-1 text-xl font-bold">
                    {faNum(r.totalPrice)} <span className="text-sm font-normal text-muted-foreground">تومان</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {faDate(r.receiptAt)}
                </div>

                <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
                  <ConfirmButton
                    title={`تأیید رسید ${r.code}؟`}
                    description={`${r.name} - ${faNum(r.peopleCount)} نفر - ${faNum(r.totalPrice)} تومان. بعد از تأیید، QR برای مشتری ارسال می‌شود.`}
                    confirmText="تأیید و ارسال QR"
                    onConfirm={() => approve(r)}
                    disabled={busyId === r._id}
                  >
                    {busyId === r._id ? <Loader2 className="animate-spin" /> : <Check aria-hidden="true" />}
                    تأیید
                  </ConfirmButton>
                  <Button variant="outline" onClick={() => setRejecting(r)} className="text-destructive hover:text-destructive">
                    <X aria-hidden="true" />
                    رد
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <RejectDialog reservation={rejecting} onClose={() => setRejecting(null)} onDone={load} />

      {/* Big receipt preview */}
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>رسید {preview?.code}</DialogTitle>
            <DialogDescription>
              {preview?.name} — مبلغ مورد انتظار: <b className="tabular">{faNum(preview?.totalPrice)}</b> تومان
            </DialogDescription>
          </DialogHeader>
          {preview && <img src={`/api/files/${preview.receiptFile}`} alt={`رسید ${preview.code}`} className="w-full rounded-lg border" />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RejectDialog({ reservation, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setReason(''), [reservation]);

  async function reject() {
    setSaving(true);
    try {
      await api.post(`/api/reservations/${reservation._id}/reject`, { reason });
      toast.success(`رزرو ${reservation.code} رد و لغو شد`);
      onClose();
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={!!reservation} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>رد رسید {reservation?.code}</DialogTitle>
          <DialogDescription>رزرو لغو می‌شود و این دلیل برای مشتری در دایرکت ارسال می‌شود.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {QUICK_REASONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setReason(q)}
              className="min-h-9 rounded-full border px-3 text-sm transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-pressed:border-primary aria-pressed:bg-red-50 aria-pressed:text-primary"
              aria-pressed={reason === q}
            >
              {q}
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reason">دلیل رد</Label>
          <Textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلاً: مبلغ واریزی کمتر از مبلغ رزرو است" />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            انصراف
          </Button>
          <Button onClick={reject} disabled={!reason.trim() || saving} className="bg-destructive text-white hover:bg-destructive/90">
            {saving && <Loader2 className="animate-spin" />}
            رد و لغو رزرو
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
