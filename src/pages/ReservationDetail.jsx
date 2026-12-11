// One reservation: all info, receipt, check-in history.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { App, Button, Card, Col, Descriptions, Image, Popconfirm, Row, Space, Table, Tag, Typography } from 'antd';
import { api } from '../api';
import { STATUS, faDate, faTime, toman } from '../utils';

export default function ReservationDetail() {
  const { id } = useParams();
  const { message } = App.useApp();
  const [r, setR] = useState(null);

  const load = () => api.get(`/api/reservations/${id}`).then(setR);
  useEffect(() => {
    load();
  }, [id]);

  async function resend() {
    try {
      await api.post(`/api/reservations/${id}/resend-ticket`);
      message.success('QR دوباره ارسال شد');
    } catch (err) {
      message.error(err.message);
    }
  }

  if (!r) return null;
  const s = STATUS[r.status];

  return (
    <>
      <Typography.Title level={3} className="page-title">
        رزرو {r.code} <Tag color={s.color}>{s.label}</Tag>
      </Typography.Title>

      <Row gutter={16}>
        <Col xs={24} md={14}>
          <Card>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="نام">{r.name || '-'}</Descriptions.Item>
              <Descriptions.Item label="اینستاگرام">
                {r.username ? `@${r.username}` : '-'} <span style={{ color: '#888' }}>({r.igUserId})</span>
              </Descriptions.Item>
              <Descriptions.Item label="شب">
                {r.night.title} - {faDate(r.night.date)}
              </Descriptions.Item>
              <Descriptions.Item label="تعداد نفرات">{r.peopleCount || '-'}</Descriptions.Item>
              <Descriptions.Item label="مبلغ">
                {r.peopleCount ? `${r.peopleCount} × ${toman(r.pricePerPerson)} = ${toman(r.totalPrice)} تومان` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="زمان رسید">{faDate(r.receiptAt)}</Descriptions.Item>
              {r.approvedBy && (
                <Descriptions.Item label="تأیید">
                  {r.approvedBy} - {faDate(r.approvedAt)}
                </Descriptions.Item>
              )}
              {r.rejectReason && <Descriptions.Item label="دلیل لغو">{r.rejectReason}</Descriptions.Item>}
              <Descriptions.Item label="ساخته شده">{faDate(r.createdAt)}</Descriptions.Item>
            </Descriptions>

            {r.status === 'PENDING_APPROVAL' && (
              <p style={{ marginTop: 16 }}>
                برای تأیید یا رد به صفحه <Link to="/receipts">رسیدها</Link> بروید.
              </p>
            )}

            {r.status === 'APPROVED' && (
              <Space style={{ marginTop: 16 }} wrap>
                <Link to={`/t/${r.qrToken}`}>
                  <Button type="primary">صفحه بلیط / ورود</Button>
                </Link>
                <Popconfirm title="QR دوباره برای مشتری ارسال شود؟" onConfirm={resend}>
                  <Button>ارسال دوباره QR</Button>
                </Popconfirm>
              </Space>
            )}
          </Card>

          {r.status === 'APPROVED' && (
            <Card title={`ورود: ${r.arrivedCount} از ${r.peopleCount} نفر`} style={{ marginTop: 16 }}>
              <Table
                size="small"
                rowKey="_id"
                pagination={false}
                dataSource={r.checkins}
                locale={{ emptyText: 'هنوز کسی وارد نشده' }}
                columns={[
                  { title: 'ساعت', dataIndex: 'at', render: faTime },
                  { title: 'تعداد', dataIndex: 'count' },
                  { title: 'توسط', dataIndex: 'by' },
                ]}
              />
            </Card>
          )}
        </Col>

        <Col xs={24} md={10}>
          {r.receiptFile && (
            <Card title="رسید">
              <Image src={`/api/files/${r.receiptFile}`} width="100%" />
            </Card>
          )}
        </Col>
      </Row>
    </>
  );
}
