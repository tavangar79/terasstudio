// The page the QR code opens: /t/<token>
// - Customer (not logged in): read-only "your reservation" card
// - Door staff / admin: check-in panel (how many people are entering now)
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Alert, App, Button, Card, Col, InputNumber, Result, Row, Space, Spin, Table, Tag } from 'antd';
import { ScanOutlined } from '@ant-design/icons';
import { api } from '../api';
import { STATUS, faDate, faTime } from '../utils';

export default function Ticket() {
  const { token } = useParams();
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api
      .get(`/api/tickets/${token}`)
      .then(setTicket)
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, [token]);

  if (error) return <Result status="error" title="بلیط نامعتبر است" subTitle="این QR در سیستم وجود ندارد." />;
  if (!ticket) return <Spin size="large" style={{ display: 'block', marginTop: 100 }} />;

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: 16 }}>
      {ticket.isStaff ? <StaffView ticket={ticket} token={token} reload={load} /> : <CustomerView ticket={ticket} />}
    </div>
  );
}

// ---------- What the customer sees ----------
function CustomerView({ ticket }) {
  const ok = ticket.status === 'APPROVED';
  return (
    <Result
      status={ok ? 'success' : 'warning'}
      title={ok ? 'بلیط شما معتبر است 🍉' : 'این رزرو فعال نیست'}
      subTitle={
        <div style={{ fontSize: 16, lineHeight: 2 }}>
          <div>{ticket.name}</div>
          <div>{ticket.night.title}</div>
          <div>{faDate(ticket.night.date)}</div>
          <div>{ticket.peopleCount} نفر</div>
          <div>کد رزرو: {ticket.code}</div>
          {ok && <div style={{ marginTop: 12 }}>لطفاً این QR را هنگام ورود به همکاران ما نشان دهید.</div>}
        </div>
      }
    />
  );
}

// ---------- What the door staff sees ----------
function StaffView({ ticket, token, reload }) {
  const { message } = App.useApp();
  const [count, setCount] = useState(ticket.remaining);
  const [saving, setSaving] = useState(false);

  // When the ticket reloads, default the number to "everyone who is left"
  useEffect(() => setCount(ticket.remaining), [ticket.remaining]);

  const approved = ticket.status === 'APPROVED';
  const full = approved && ticket.remaining <= 0;
  const lastCheckin = ticket.checkins[ticket.checkins.length - 1];

  async function checkIn() {
    setSaving(true);
    try {
      await api.post(`/api/tickets/${token}/checkin`, { count });
      message.success(`ورود ${count} نفر ثبت شد ✅`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSaving(false);
      reload();
    }
  }

  async function undo() {
    try {
      await api.post(`/api/tickets/${token}/undo`);
      message.success('آخرین ورود حذف شد');
      reload();
    } catch (err) {
      message.error(err.message);
    }
  }

  // Background color: green = can enter, yellow = some already entered, red = problem / already used
  const color = !approved || full ? '#ffebee' : ticket.arrivedCount > 0 ? '#fff8e1' : '#e8f5e9';

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Link to="/door/scan">
        <Button icon={<ScanOutlined />} block size="large">
          اسکن QR بعدی
        </Button>
      </Link>

      {!approved && (
        <Alert type="error" showIcon title={`این رزرو تأیید نشده است (${STATUS[ticket.status]?.label}) — اجازه ورود ندارد`} />
      )}
      {approved && !ticket.isRightNight && (
        <Alert type="warning" showIcon title={`توجه: این بلیط برای «${ticket.night.title}» است (${faDate(ticket.night.date)})، نه امشب!`} />
      )}
      {full && (
        <Alert
          type="error"
          showIcon
          title="این بلیط قبلاً استفاده شده است"
          description={`همه ${ticket.peopleCount} نفر وارد شده‌اند. آخرین ورود: ساعت ${faTime(lastCheckin?.at)} توسط ${lastCheckin?.by}`}
        />
      )}

      <Card style={{ background: color }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>{ticket.name}</div>
        <div style={{ color: '#555' }}>
          {ticket.username ? `@${ticket.username}` : ticket.igUserId} · {ticket.code} · <Tag>{ticket.night.title}</Tag>
        </div>

        <Row gutter={8} style={{ textAlign: 'center', marginTop: 16 }}>
          <Col span={8}>
            <div className="big-number">{ticket.peopleCount}</div>
            رزرو شده
          </Col>
          <Col span={8}>
            <div className="big-number" style={{ color: '#2e7d32' }}>
              {ticket.arrivedCount}
            </div>
            وارد شده
          </Col>
          <Col span={8}>
            <div className="big-number" style={{ color: '#e65100' }}>
              {ticket.remaining}
            </div>
            باقی‌مانده
          </Col>
        </Row>
      </Card>

      {approved && !full && (
        <Card title="چند نفر الان وارد می‌شوند؟">
          <Space.Compact style={{ width: '100%', marginBottom: 12 }}>
            <Button size="large" onClick={() => setCount(Math.max(1, count - 1))}>
              −
            </Button>
            <InputNumber
              size="large"
              min={1}
              max={ticket.remaining}
              value={count}
              onChange={(v) => setCount(v || 1)}
              style={{ width: '100%', textAlign: 'center' }}
            />
            <Button size="large" onClick={() => setCount(Math.min(ticket.remaining, count + 1))}>
              +
            </Button>
          </Space.Compact>
          <Button type="primary" size="large" block loading={saving} onClick={checkIn}>
            ثبت ورود {count} نفر
          </Button>
        </Card>
      )}

      <Card title="تاریخچه ورود" size="small" extra={ticket.role === 'admin' && ticket.checkins.length > 0 && <a onClick={undo}>حذف آخرین ورود</a>}>
        <Table
          size="small"
          rowKey="_id"
          pagination={false}
          dataSource={ticket.checkins}
          locale={{ emptyText: 'هنوز کسی وارد نشده' }}
          columns={[
            { title: 'ساعت', dataIndex: 'at', render: faTime },
            { title: 'تعداد', dataIndex: 'count' },
            { title: 'توسط', dataIndex: 'by' },
          ]}
        />
      </Card>
    </Space>
  );
}
