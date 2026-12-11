// The event nights: keyword, date, price, capacity, description text.
import { useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Switch, Table, Tag, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { api } from '../api';
import { faDate, toman } from '../utils';

// Date -> "2026-12-20T20:00" (format of <input type="datetime-local">, in the browser's time zone)
const toInput = (d) => {
  const date = new Date(d);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function Nights() {
  const { message } = App.useApp();
  const [nights, setNights] = useState([]);
  const [editing, setEditing] = useState(null); // null = closed, {} = new night, night = edit
  const [form] = Form.useForm();

  const load = () => api.get('/api/nights').then(setNights);
  useEffect(() => {
    load();
  }, []);

  function open(night) {
    setEditing(night);
    form.setFieldsValue(night._id ? { ...night, date: toInput(night.date) } : { active: true, pricePerPerson: 1200000, capacity: 100 });
  }

  async function save() {
    const values = await form.validateFields();
    const body = { ...values, date: new Date(values.date).toISOString() };
    try {
      if (editing._id) await api.put(`/api/nights/${editing._id}`, body);
      else await api.post('/api/nights', body);
      message.success('ذخیره شد');
      setEditing(null);
      load();
    } catch (err) {
      message.error(err.message);
    }
  }

  return (
    <>
      <Typography.Title level={3} className="page-title">
        شب‌ها
      </Typography.Title>
      <Button type="primary" icon={<PlusOutlined />} onClick={() => open({})} style={{ marginBottom: 16 }}>
        شب جدید
      </Button>

      <Table
        rowKey="_id"
        dataSource={nights}
        pagination={false}
        scroll={{ x: true }}
        columns={[
          { title: 'عنوان', dataIndex: 'title' },
          { title: 'کلمه کلیدی', dataIndex: 'keyword', render: (k) => <Tag color="red">{k}</Tag> },
          { title: 'تاریخ', dataIndex: 'date', render: faDate },
          { title: 'قیمت هر نفر', dataIndex: 'pricePerPerson', render: toman },
          { title: 'ظرفیت', dataIndex: 'capacity' },
          { title: 'فعال', dataIndex: 'active', render: (a) => (a ? '✅' : '❌') },
          { title: '', render: (n) => <Button onClick={() => open(n)}>ویرایش</Button> },
        ]}
      />

      <Modal open={!!editing} title={editing?._id ? 'ویرایش شب' : 'شب جدید'} onOk={save} onCancel={() => setEditing(null)} okText="ذخیره" cancelText="انصراف">
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="عنوان" rules={[{ required: true }]}>
            <Input placeholder="شب اول یلدا" />
          </Form.Item>
          <Form.Item name="keyword" label="کلمه کلیدی (مشتری این را در دایرکت می‌فرستد)" rules={[{ required: true }]}>
            <Input placeholder="yalda1" />
          </Form.Item>
          <Form.Item name="date" label="تاریخ و ساعت شروع" rules={[{ required: true }]}>
            <Input type="datetime-local" />
          </Form.Item>
          <Form.Item name="pricePerPerson" label="قیمت هر نفر (تومان)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={0} step={100000} formatter={(v) => toman(v)} parser={(v) => v.replace(/,/g, '')} />
          </Form.Item>
          <Form.Item name="capacity" label="ظرفیت (نفر)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>
          <Form.Item name="description" label="توضیحات رویداد (مرحله ۳ برای مشتری ارسال می‌شود)">
            <Input.TextArea rows={5} />
          </Form.Item>
          <Form.Item name="active" label="فعال" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
