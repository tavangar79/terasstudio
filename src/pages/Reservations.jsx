// All reservations with filters (night, step, search).
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Input, Select, Space, Table, Tag, Typography } from 'antd';
import { api } from '../api';
import { STATUS, faDate, toman } from '../utils';

export default function Reservations() {
  const [params, setParams] = useSearchParams(); // filters live in the URL, e.g. ?status=APPROVED
  const [nights, setNights] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const night = params.get('night') || '';
  const status = params.get('status') || '';
  const q = params.get('q') || '';

  useEffect(() => {
    api.get('/api/nights').then(setNights);
  }, []);

  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams({ night, status, q }).toString();
    api.get(`/api/reservations?${query}`).then(setList).finally(() => setLoading(false));
  }, [night, status, q]);

  function setFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return (
    <>
      <Typography.Title level={3} className="page-title">
        رزروها ({list.length})
      </Typography.Title>

      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          style={{ width: 180 }}
          value={night}
          onChange={(v) => setFilter('night', v)}
          options={[{ value: '', label: 'همه شب‌ها' }, ...nights.map((n) => ({ value: n._id, label: n.title }))]}
        />
        <Select
          style={{ width: 180 }}
          value={status}
          onChange={(v) => setFilter('status', v)}
          options={[{ value: '', label: 'همه مراحل' }, ...Object.entries(STATUS).map(([k, s]) => ({ value: k, label: s.label }))]}
        />
        <Input.Search
          placeholder="نام، آیدی، کد رزرو"
          defaultValue={q}
          allowClear
          onSearch={(v) => setFilter('q', v)}
          style={{ width: 240 }}
        />
      </Space>

      <Table
        rowKey="_id"
        loading={loading}
        dataSource={list}
        scroll={{ x: true }}
        onRow={(r) => ({ style: { cursor: 'pointer' }, onClick: () => navigate(`/reservations/${r._id}`) })}
        columns={[
          { title: 'کد', dataIndex: 'code' },
          { title: 'نام', dataIndex: 'name', render: (v) => v || '-' },
          { title: 'اینستاگرام', render: (r) => (r.username ? `@${r.username}` : r.igUserId) },
          { title: 'شب', render: (r) => r.night?.title },
          { title: 'نفرات', dataIndex: 'peopleCount', render: (v) => v || '-' },
          { title: 'مبلغ', dataIndex: 'totalPrice', render: toman },
          { title: 'مرحله', dataIndex: 'status', render: (s) => <Tag color={STATUS[s]?.color}>{STATUS[s]?.label}</Tag> },
          { title: 'ورود', render: (r) => (r.status === 'APPROVED' ? `${r.arrivedCount} / ${r.peopleCount}` : '-') },
          { title: 'آخرین تغییر', dataIndex: 'updatedAt', render: faDate },
        ]}
      />
    </>
  );
}
