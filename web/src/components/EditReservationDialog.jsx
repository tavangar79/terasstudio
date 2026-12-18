// Button + dialog to edit a reservation's name, people count and admin note.
// <EditReservationDialog reservation={r} onSaved={load} />
import { useEffect, useState } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import Field from '@/components/Field';
import { api } from '@/api';
import { faNum } from '@/utils';

export default function EditReservationDialog({ reservation, onSaved }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [count, setCount] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Fill the form with the current values each time the dialog opens
  useEffect(() => {
    if (!open) return;
    setName(reservation.name || '');
    setCount(reservation.peopleCount ? String(reservation.peopleCount) : '');
    setDescription(reservation.description || '');
  }, [open, reservation]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { name, description };
      if (count) body.peopleCount = Number(count);
      await api.put(`/api/reservations/${reservation._id}`, body);
      toast.success('رزرو ویرایش شد');
      setOpen(false);
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Pencil aria-hidden="true" />
        ویرایش
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={save} className="space-y-4">
            <DialogHeader>
              <DialogTitle>ویرایش رزرو {reservation.code}</DialogTitle>
              <DialogDescription>به مشتری پیامی ارسال نمی‌شود. قیمت هر نفر تغییر نمی‌کند، فقط مبلغ کل دوباره حساب می‌شود.</DialogDescription>
            </DialogHeader>

            <Field id="edit-name" label="نام">
              <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>

            <Field
              id="edit-count"
              label="تعداد نفرات"
              hint={reservation.arrivedCount > 0 ? `${faNum(reservation.arrivedCount)} نفر وارد شده‌اند، کمتر از این نمی‌شود.` : undefined}
            >
              <Input
                id="edit-count"
                type="number"
                min={Math.max(1, reservation.arrivedCount)}
                dir="ltr"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
            </Field>

            <Field id="edit-description" label="توضیحات" hint="فقط برای ادمین‌ها، برای مشتری ارسال نمی‌شود. در جستجوی رزروها هم پیدا می‌شود.">
              <Textarea id="edit-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                انصراف
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />}
                ذخیره
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
