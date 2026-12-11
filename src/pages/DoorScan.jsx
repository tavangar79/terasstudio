// Scan the customer's QR with the phone camera, then open its ticket page.
// ⚠️ Browsers only allow the camera on https:// (or http://localhost).
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert, Button, Card, Typography } from 'antd';
import { Html5Qrcode } from 'html5-qrcode';

export default function DoorScan() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [lastText, setLastText] = useState('');
  const doneRef = useRef(false);

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader');
    doneRef.current = false;

    const startPromise = scanner
      .start(
        { facingMode: 'environment' }, // back camera
        { fps: 10, qrbox: 250 },
        (text) => {
          if (doneRef.current) return;
          // QR looks like https://site.com/t/<token>
          const match = text.match(/\/t\/([\w-]+)/);
          if (!match) return setLastText(text); // not our QR
          doneRef.current = true;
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
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      <Typography.Title level={3} className="page-title">
        اسکن QR
      </Typography.Title>

      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          title="دوربین باز نشد"
          description={`اجازه دسترسی به دوربین را بدهید. سایت باید https باشد. (${error})`}
        />
      )}
      {lastText && <Alert type="warning" style={{ marginBottom: 16 }} title={`این QR مربوط به سیستم ما نیست: ${lastText}`} />}

      <Card>
        <div id="qr-reader" style={{ width: '100%' }} />
      </Card>

      <Button block style={{ marginTop: 16 }} onClick={() => navigate('/door/tonight')}>
        QR کار نمی‌کند؟ جستجو با نام
      </Button>
    </div>
  );
}
