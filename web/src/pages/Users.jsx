// Panel users: admin (everything) and door (only check-in).
import { useEffect, useState } from 'react';
import { App, Button, Card, Form, Input, Popconfirm, Select, Space, Table, Typography } from 'antd';
import { api } from '../api';

const ROLES = [
  { value: 'admin', label: 'مدیر (همه امکانات)' },
  { value: 'door', label: 'درب ورودی (فقط اسکن)' },
];

export default function Users() {
  const { message } = App.useApp();
  const [users, setUsers] = useState([]);
  const [form] = Form.useForm();

  const load = () => api.get('/api/users').then(setUsers);
  useEffect(() => {
    load();
  }, []);

  async function run(promise, ok) {
    try {
      await promise;
      message.success(ok);
      load();
    } catch (err) {
      message.error(err.message);
    }
  }

  function changePassword(user) {
    const password = window.prompt(`رمز جدید برای ${user.username}:`);
    if (password) run(api.put(`/api/users/${user._id}`, { password }), 'رمز تغییر کرد');
  }

  return (
    <>
      <Typography.Title level={3} className="page-title">
        کاربران
      </Typography.Title>

      <Card title="کاربر جدید" style={{ marginBottom: 16, maxWidth: 700 }}>
        <Form
          form={form}
          layout="inline"
          initialValues={{ role: 'door' }}
          onFinish={(v) => run(api.post('/api/users', v), 'کاربر ساخته شد').then(() => form.resetFields())}
        >
          <Form.Item name="username" rules={[{ required: true }]}>
            <Input placeholder="نام کاربری" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true }]}>
            <Input.Password placeholder="رمز" />
          </Form.Item>
          <Form.Item name="role">
            <Select options={ROLES} style={{ width: 170 }} />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            افزودن
          </Button>
        </Form>
      </Card>

      <Table
        rowKey="_id"
        dataSource={users}
        pagination={false}
        style={{ maxWidth: 700 }}
        columns={[
          { title: 'نام کاربری', dataIndex: 'username' },
          {
            title: 'نقش',
            render: (u) => (
              <Select
                value={u.role}
                options={ROLES}
                style={{ width: 170 }}
                onChange={(role) => run(api.put(`/api/users/${u._id}`, { role }), 'نقش تغییر کرد')}
              />
            ),
          },
          {
            title: '',
            render: (u) => (
              <Space>
                <Button onClick={() => changePassword(u)}>تغییر رمز</Button>
                <Popconfirm title="حذف شود؟" onConfirm={() => run(api.delete(`/api/users/${u._id}`), 'حذف شد')}>
                  <Button danger>حذف</Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </>
  );
}
