// Scan the customer's QR with the phone camera, then open its ticket page.
// ⚠️ Browsers only allow the camera on https:// (or http://localhost).
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CameraOff, Search, TriangleAlert } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/PageHeader';

export default function DoorScan() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [foreign, setForeign] = useState(''); // a QR that is not ours
  const doneRef = useRef(false);

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader');
    doneRef.current = false;

    const startPromise = scanner
      .start(
        { facingMode: 'environment' }, // back camera
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (text) => {
          if (doneRef.current) return;
          // Our QR looks like https://site.com/t/<token>
          const match = text.match(/\/t\/([\w-]+)/);
          if (!match) return setForeign(text);
          doneRef.current = true;
          navigator.vibrate?.(60);
          navigate(`/t/${match[1]}`);
        },
        () => {}, // "no QR in this frame" - ignore
      )
      .catch((err) => setError(String(err)));

    // Stop the camera when we leave the page
    return () => {
      startPromise.then(() => scanner.isScanning && scanner.stop()).catch(() => {});
    };
  }, [navigate]);

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="اسکن QR" description="دوربین را روی QR مهمان بگیرید." />

      {error && (
        <div role="alert" className="mb-4 flex gap-3 rounded-xl border border-red-200 bg-danger-soft p-4 text-red-900">
          <CameraOff className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="text-sm">
            <p className="font-bold">دوربین باز نشد</p>
            <p className="mt-1">اجازه دسترسی به دوربین را بدهید. سایت باید با https باز شده باشد.</p>
          </div>
        </div>
      )}
      {foreign && (
        <div role="alert" className="mb-4 flex gap-3 rounded-xl border border-amber-200 bg-warning-soft p-4 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          این QR مربوط به سیستم ما نیست.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border-4 border-sidebar bg-sidebar">
        <div id="qr-reader" className="w-full [&_video]:w-full" />
      </div>

      <Button asChild variant="outline" size="lg" className="mt-4 w-full">
        <Link to="/door/tonight">
          <Search aria-hidden="true" />
          QR کار نمی‌کند؟ جستجو با نام
        </Link>
      </Button>
    </div>
  );
}
