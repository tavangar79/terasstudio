// Card number, limits, and all texts the bot sends.
import { useEffect, useState } from 'react';
import { App, Button, Card, Form, Input, InputNumber, Typography } from 'antd';
import { api } from '../api';

// What each text is for, and which {values} it can use
const TEXT_HELP = {
  notFollowing: 'کاربر فالو نکرده (با دکمه)',
  stillNotFollowing: 'بعد از زدن دکمه هنوز فالو نکرده',
  followButton: 'متن دکمه فالو',
  askName: 'پرسیدن نام',
  badName: 'نام نامعتبر',
  askCount: 'پرسیدن تعداد نفرات — {name}',
  badCount: 'عدد نامعتبر — {max}',
  notEnoughSeats: 'ظرفیت کافی نیست — {night} {left}',
  nightFull: 'ظرفیت تکمیل — {night}',
  payment: 'مبلغ و شماره کارت — {count} {price} {total} {card} {owner} {hours}',
  askReceiptImage: 'مشتری به جای عکس رسید متن فرستاده',
  receiptReceived: 'رسید دریافت شد — {code}',
  approved: 'تأیید رزرو (همراه QR) — {night} {name} {count} {code}',
  rejected: 'رد رسید — {reason} {keyword}',
  expired: 'تمام شدن مهلت رسید — {code} {keyword}',
};

export default function Settings() {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [defaults, setDefaults] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/settings').then((s) => {
      setDefaults(s.defaultTexts);
      form.setFieldsValue(s);
    });
  }, []);

  async function save(values) {
    setSaving(true);
    try {
      await api.put('/api/settings', values);
      message.success('تنظیمات ذخیره شد');
    } catch (err) {
      message.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Typography.Title level={3} className="page-title">
        تنظیمات
      </Typography.Title>
      <Form form={form} layout="vertical" onFinish={save} style={{ maxWidth: 800 }}>
        <Card title="پرداخت و محدودیت‌ها" style={{ marginBottom: 16 }}>
          <Form.Item name="cardNumber" label="شماره کارت" rules={[{ required: true }]}>
            <Input dir="ltr" />
          </Form.Item>
          <Form.Item name="cardOwner" label="به نام">
            <Input />
          </Form.Item>
          <Form.Item name="maxPeople" label="حداکثر نفرات در هر رزرو">
            <InputNumber min={1} />
          </Form.Item>
          <Form.Item name="holdHours" label="مهلت ارسال رسید (ساعت) — بعد از آن جای رزرو آزاد می‌شود">
            <InputNumber min={1} />
          </Form.Item>
        </Card>

        <Card title="متن پیام‌های ربات" style={{ marginBottom: 16 }}>
          {Object.keys(TEXT_HELP).map((key) => (
            <Form.Item
              key={key}
              name={['texts', key]}
              label={
                <span>
                  {TEXT_HELP[key]}{' '}
                  <a onClick={() => form.setFieldValue(['texts', key], defaults[key])} style={{ fontSize: 12 }}>
                    (متن پیش‌فرض)
                  </a>
                </span>
              }
            >
              <Input.TextArea autoSize={{ minRows: 1, maxRows: 8 }} />
            </Form.Item>
          ))}
        </Card>

        <Button type="primary" htmlType="submit" loading={saving} size="large">
          ذخیره
        </Button>
      </Form>
    </>
  );
}
