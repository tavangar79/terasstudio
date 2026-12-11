// Step 10 for the admin: see the receipts and approve / reject them.
import { useEffect, useState } from 'react';
import { App, Button, Card, Col, Empty, Image, Input, Modal, Popconfirm, Row, Space, Tag, Typography } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { api } from '../api';
import { faDate, toman } from '../utils';

// Quick reasons the admin can click instead of typing
const QUICK_REASONS = ['مبلغ واریزی اشتباه است', 'رسید نامعتبر است', 'واریزی به حساب ما نرسیده است'];

export default function Receipts() {
  const { message } = App.useApp();
  const [list, setList] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null); // reservation we are rejecting (opens the modal)
  const [reason, setReason] = useState('');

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
      message.success(`${r.code} تأیید شد و QR ارسال شد`);
      load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function reject() {
    if (!reason.trim()) return message.warning('دلیل رد را بنویسید');
    setBusyId(rejecting._id);
    try {
      await api.post(`/api/reservations/${rejecting._id}/reject`, { reason });
      message.success(`${rejecting.code} رد شد`);
      setRejecting(null);
      setReason('');
      load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Typography.Title level={3} className="page-title">
        رسیدهای در انتظار بررسی ({list.length})
      </Typography.Title>

      {list.length === 0 && <Empty description="رسید جدیدی نیست" />}

      <Row gutter={[16, 16]}>
        {list.map((r) => (
          <Col xs={24} sm={12} lg={8} xl={6} key={r._id}>
            <Card
              cover={
                r.receiptFile ? (
                  <Image src={`/api/files/${r.receiptFile}`} height={260} style={{ objectFit: 'cover' }} />
                ) : (
                  <div style={{ padding: 24, textAlign: 'center' }}>
                    عکس ذخیره نشد. <a href={r.receiptUrl} target="_blank">لینک اینستاگرام</a>
                  </div>
                )
              }
              actions={[
                <Popconfirm key="ok" title="رسید تأیید شود و QR ارسال شود؟" onConfirm={() => approve(r)}>
                  <Button type="primary" icon={<CheckOutlined />} loading={busyId === r._id}>
                    تأیید
                  </Button>
                </Popconfirm>,
                <Button key="no" danger icon={<CloseOutlined />} onClick={() => setRejecting(r)}>
                  رد
                </Button>,
              ]}
            >
              <Space orientation="vertical" size={2}>
                <b>
                  {r.name} <Tag>{r.code}</Tag>
                </b>
                <span>@{r.username || r.igUserId}</span>
                <span>{r.night?.title}</span>
                <span>
                  {r.peopleCount} نفر × {toman(r.pricePerPerson)} =
                </span>
                <b style={{ fontSize: 18 }}>{toman(r.totalPrice)} تومان</b>
                <span style={{ color: '#888' }}>{faDate(r.receiptAt)}</span>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal
        open={!!rejecting}
        title={`رد رسید ${rejecting?.code || ''}`}
        okText="رد و لغو رزرو"
        okButtonProps={{ danger: true, loading: busyId === rejecting?._id }}
        cancelText="انصراف"
        onOk={reject}
        onCancel={() => setRejecting(null)}
      >
        <p>رزرو لغو می‌شود و این دلیل برای مشتری ارسال می‌شود:</p>
        <Space wrap style={{ marginBottom: 8 }}>
          {QUICK_REASONS.map((q) => (
            <Tag key={q} style={{ cursor: 'pointer' }} onClick={() => setReason(q)}>
              {q}
            </Tag>
          ))}
        </Space>
        <Input.TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </>
  );
}
