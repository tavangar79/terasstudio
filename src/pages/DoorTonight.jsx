// List of tonight's guests: who came, who didn't. Search by name if a QR doesn't work.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Card, Col, Input, Progress, Row, Select, Statistic, Table, Tag, Typography } from 'antd';
import { api } from '../api';
import { faDate } from '../utils';

export default function DoorTonight() {
  const navigate = useNavigate();
  const [nightId, setNightId] = useState('');
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    const load = () =>
      api.get(`/api/door/tonight?${new URLSearchParams({ night: nightId, q })}`).then((d) => {
        setData(d);
        if (!nightId && d.night) setNightId(d.night._id);
      });
    load();
    const timer = setInterval(load, 10000); // refresh every 10 seconds
    return () => clearInterval(timer);
  }, [nightId, q]);

  if (!data) return null;
  if (!data.night) return <Typography.Text>هیچ شب فعالی وجود ندارد.</Typography.Text>;
  const { totals } = data;

  return (
    <>
      <Typography.Title level={3} className="page-title">
        ورودی امشب
      </Typography.Title>

      <Select
        value={nightId}
        onChange={setNightId}
        style={{ width: 'calc(100% - 56px)', maxWidth: 320, marginBottom: 16 }}
        options={data.nights.map((n) => ({ value: n._id, label: `${n.title} - ${faDate(n.date)}` }))}
      />

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={8}>
            <Statistic title="مهمان‌ها" value={totals.expected} />
          </Col>
          <Col span={8}>
            <Statistic title="وارد شده" value={totals.arrived} />
          </Col>
          <Col span={8}>
            <Statistic title="نیامده" value={totals.expected - totals.arrived} />
          </Col>
        </Row>
        <Progress percent={totals.expected ? Math.round((totals.arrived / totals.expected) * 100) : 0} />
      </Card>

      <Input.Search
        placeholder="جستجو: نام، آیدی اینستاگرام یا کد رزرو"
        allowClear
        size="large"
        onSearch={setQ}
        style={{ marginBottom: 16 }}
      />

      <Table
        rowKey="_id"
        dataSource={data.reservations}
        pagination={{ pageSize: 50 }}
        scroll={{ x: true }}
        onRow={(r) => ({ style: { cursor: 'pointer' }, onClick: () => navigate(`/t/${r.qrToken}`) })}
        columns={[
          { title: 'نام', dataIndex: 'name' },
          { title: 'اینستاگرام', dataIndex: 'username', render: (u) => (u ? `@${u}` : '-') },
          { title: 'کد', dataIndex: 'code' },
          {
            title: 'ورود',
            render: (r) => {
              const color = r.arrivedCount === 0 ? 'default' : r.arrivedCount < r.peopleCount ? 'orange' : 'green';
              return <Tag color={color}>{`${r.arrivedCount} / ${r.peopleCount}`}</Tag>;
            },
          },
        ]}
      />
    </>
  );
}
