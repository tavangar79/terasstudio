// Button + dialog to move a reservation to another night.
// <MoveNightDialog reservation={r} onMoved={setR} />
import { useEffect, useState } from 'react';
import { ArrowLeftRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import Field from '@/components/Field';
import { api } from '@/api';
import { faDate } from '@/utils';

export default function MoveNightDialog({ reservation, onMoved }) {
  const [open, setOpen] = useState(false);
  const [nights, setNights] = useState([]);
  const [night, setNight] = useState('');
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load the nights when the dialog opens (all nights except the current one)
  useEffect(() => {
    if (!open) return;
    setNight('');
    api.get('/api/nights').then((list) => setNights(list.filter((n) => n._id !== reservation.night._id)));
  }, [open, reservation.night._id]);

  async function move() {
    setSaving(true);
    try {
      await api.post(`/api/reservations/${reservation._id}/move`, { night, notify });
      toast.success('رزرو به شب جدید منتقل شد');
      setOpen(false);
      onMoved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <ArrowLeftRight aria-hidden="true" />
        انتقال به شب دیگر
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>انتقال رزرو {reservation.code}</DialogTitle>
            <DialogDescription>
              از «{reservation.night.title}» به شب دیگر. مبلغ پرداختی تغییر نمی‌کند و QR قبلی معتبر می‌ماند.
            </DialogDescription>
          </DialogHeader>

          <Field id="move-night" label="شب جدید">
            <Select value={night} onValueChange={setNight}>
              <SelectTrigger id="move-night" className="w-full">
                <SelectValue placeholder="یک شب انتخاب کنید" />
              </SelectTrigger>
              <SelectContent>
                {nights.map((n) => (
                  <SelectItem key={n._id} value={n._id}>
                    {n.title} — {faDate(n.date)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="move-notify">پیام به مشتری</Label>
              <p className="text-xs text-muted-foreground">متن «انتقال رزرو» از تنظیمات در دایرکت ارسال می‌شود.</p>
            </div>
            <Switch id="move-notify" checked={notify} onCheckedChange={setNotify} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              انصراف
            </Button>
            <Button onClick={move} disabled={!night || saving}>
              {saving && <Loader2 className="animate-spin" />}
              انتقال
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
