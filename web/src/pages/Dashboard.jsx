// For each night: capacity bar + how many reservations are at each step.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Card, Col, Progress, Row, Statistic, Table, Tag, Typography } from 'antd';
import { api } from '../api';
import { STATUS, faDate } from '../utils';

export default function Dashboard() {
  const [stats, setStats] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const load = () => api.get('/api/stats').then(setStats);
    load();
    const timer = setInterval(load, 15000); // refresh every 15 seconds
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <Typography.Title level={3} className="page-title">
        داشبورد
      </Typography.Title>
      <Row gutter={[16, 16]}>
        {stats.map(({ night, byStatus, sold, held, free, arrived }) => {
          const steps = Object.entries(STATUS).map(([key, s]) => ({ key, ...s, ...byStatus[key] }));
          return (
            <Col xs={24} lg={12} key={night._id}>
              <Card title={`${night.title} (${night.keyword})`} extra={faDate(night.date)}>
                <Row gutter={16}>
                  <Col span={6}>
                    <Statistic title="فروخته" value={sold} />
                  </Col>
                  <Col span={6}>
                    <Statistic title="رزرو موقت" value={held} />
                  </Col>
                  <Col span={6}>
                    <Statistic title="خالی" value={free} />
                  </Col>
                  <Col span={6}>
                    <Statistic title="وارد شده" value={arrived} />
                  </Col>
                </Row>
                <Progress
                  style={{ margin: '16px 0' }}
                  percent={Math.round(((sold + held) / night.capacity) * 100)}
                  success={{ percent: Math.round((sold / night.capacity) * 100) }}
                  format={() => `${sold + held} / ${night.capacity}`}
                />
                <Table
                  size="small"
                  pagination={false}
                  rowKey="key"
                  dataSource={steps}
                  onRow={(row) => ({
                    style: { cursor: 'pointer' },
                    onClick: () => navigate(`/reservations?night=${night._id}&status=${row.key}`),
                  })}
                  columns={[
                    { title: 'مرحله', dataIndex: 'label', render: (label, row) => <Tag color={row.color}>{label}</Tag> },
                    { title: 'تعداد رزرو', dataIndex: 'reservations' },
                    { title: 'تعداد نفرات', dataIndex: 'people' },
                  ]}
                />
              </Card>
            </Col>
          );
        })}
      </Row>
    </>
  );
}
