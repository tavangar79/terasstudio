// Persian labels and colors for each reservation status (step)
export const STATUS = {
  CHECK_FOLLOW: { label: 'بررسی فالو', color: 'default' },
  WAIT_FOLLOW: { label: 'منتظر فالو', color: 'orange' },
  WAIT_NAME: { label: 'منتظر نام', color: 'blue' },
  WAIT_COUNT: { label: 'منتظر تعداد', color: 'blue' },
  WAIT_RECEIPT: { label: 'منتظر رسید', color: 'gold' },
  PENDING_APPROVAL: { label: 'بررسی رسید', color: 'purple' },
  APPROVED: { label: 'تأیید شده', color: 'green' },
  CANCELLED: { label: 'لغو شده', color: 'red' },
  EXPIRED: { label: 'منقضی', color: 'default' },
};

// 8400000 -> "8,400,000"
export const toman = (n) => (n || n === 0 ? Number(n).toLocaleString('en-US') : '-');

// Date in Persian (Jalali) calendar, Tehran time. Example: "۳۰ آذر ۱۴۰۵، ۲۰:۰۰"
export const faDate = (d) =>
  d ? new Date(d).toLocaleString('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'medium', timeStyle: 'short' }) : '-';

export const faTime = (d) => (d ? new Date(d).toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }) : '-');
