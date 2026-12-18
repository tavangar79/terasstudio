// One reservation: all info, receipt, check-in history.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowRight, QrCode, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmButton from '@/components/ConfirmButton';
import Loading from '@/components/Loading';
import MoveNightDialog from '@/components/MoveNightDialog';
import EditReservationDialog from '@/components/EditReservationDialog';
import { api } from '@/api';
import { faDate, faNum, faTime, toman } from '@/utils';

export default function ReservationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [r, setR] = useState(null);

  const load = () => api.get(`/api/reservations/${id}`).then(setR);
  useEffect(() => {
    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function resend() {
    try {
      await api.post(`/api/reservations/${id}/resend-ticket`);
      toast.success('QR دوباره برای مشتری ارسال شد');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove() {
    try {
      await api.delete(`/api/reservations/${id}`);
      toast.success('رزرو حذف شد');
      navigate('/reservations');
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (!r) return <Loading />;

  // Only reservations that hold seats, and nobody has entered yet, can move to another night
  const canMove = ['WAIT_RECEIPT', 'PENDING_APPROVAL', 'APPROVED'].includes(r.status) && r.arrivedCount === 0;

  const rows = [
    ['نام', r.name || '—'],
    ['اینستاگرام', <span dir="ltr">{r.username ? `@${r.username}` : '—'}</span>],
    ['شناسه کاربر', <span className="font-mono text-xs">{r.igUserId}</span>],
    ['شب', `${r.night.title} — ${faDate(r.night.date)}`],
    ['تعداد نفرات', faNum(r.peopleCount)],
    ['مبلغ', r.peopleCount ? `${faNum(r.peopleCount)} × ${toman(r.pricePerPerson)} = ${toman(r.totalPrice)} تومان` : '—'],
    ['زمان رسید', faDate(r.receiptAt)],
    ['توضیحات', r.description ? <span className="whitespace-pre-line">{r.description}</span> : '—'],
    r.approvedBy && ['تأیید شده توسط', `${r.approvedBy} — ${faDate(r.approvedAt)}`],
    r.rejectReason && ['دلیل لغو', r.rejectReason],
    r.movedBy && ['منتقل شده', `از «${r.movedFrom}» توسط ${r.movedBy} — ${faDate(r.movedAt)}`],
    ['شروع گفتگو', faDate(r.createdAt)],
  ].filter(Boolean);

  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ms-3 text-muted-foreground">
        <Link to="/reservations">
          <ArrowRight aria-hidden="true" />
          بازگشت به رزروها
        </Link>
      </Button>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            رزرو <span className="font-mono">{r.code}</span> <StatusBadge status={r.status} />
          </span>
        }
        actions={
          <>
            <EditReservationDialog reservation={r} onSaved={load} />
            {canMove && <MoveNightDialog reservation={r} onMoved={load} />}
            {r.status === 'APPROVED' && (
              <>
              <Button asChild>
                <Link to={`/t/${r.qrToken}`}>
                  <QrCode aria-hidden="true" />
                  صفحه بلیط / ورود
                </Link>
              </Button>
              <ConfirmButton variant="outline" title="QR دوباره برای مشتری ارسال شود؟" confirmText="ارسال" onConfirm={resend}>
                <Send aria-hidden="true" />
                ارسال دوباره QR
              </ConfirmButton>
              </>
            )}
            <ConfirmButton
              variant="destructive"
              title={`رزرو ${r.code} حذف شود؟`}
              description="این کار برگشت ندارد. رسید پرداخت هم پاک می‌شود و QR این رزرو دیگر کار نمی‌کند. به مشتری پیامی ارسال نمی‌شود."
              confirmText="حذف"
              onConfirm={remove}
            >
              <Trash2 aria-hidden="true" />
              حذف
            </ConfirmButton>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>اطلاعات رزرو</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                {rows.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-3 gap-4 py-3 text-sm">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="col-span-2 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              {r.status === 'PENDING_APPROVAL' && (
                <p className="mt-4 rounded-lg bg-violet-50 p-3 text-sm text-violet-900">
                  این رسید منتظر بررسی است. برای تأیید یا رد به صفحه{' '}
                  <Link to="/receipts" className="font-medium underline">
                    رسیدها
                  </Link>{' '}
                  بروید.
                </p>
              )}
            </CardContent>
          </Card>

          {r.status === 'APPROVED' && (
            <Card>
              <CardHeader>
                <CardTitle>ورود مهمان‌ها</CardTitle>
                <CardDescription className="tabular">
                  {faNum(r.arrivedCount)} از {faNum(r.peopleCount)} نفر وارد شده‌اند
                </CardDescription>
              </CardHeader>
              <CardContent>
                {r.checkins.length === 0 ? (
                  <p className="text-sm text-muted-foreground">هنوز کسی وارد نشده است.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ساعت</TableHead>
                        <TableHead>تعداد</TableHead>
                        <TableHead>ثبت توسط</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {r.checkins.map((c) => (
                        <TableRow key={c._id}>
                          <TableCell>{faTime(c.at)}</TableCell>
                          <TableCell className="tabular">{faNum(c.count)} نفر</TableCell>
                          <TableCell>{c.by}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {r.receiptFile && (
          <Card className="h-fit lg:col-span-2">
            <CardHeader>
              <CardTitle>رسید پرداخت</CardTitle>
            </CardHeader>
            <CardContent>
              <a href={`/api/files/${r.receiptFile}`} target="_blank" rel="noreferrer" className="block focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <img src={`/api/files/${r.receiptFile}`} alt={`رسید ${r.code}`} className="w-full rounded-lg border" />
              </a>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
