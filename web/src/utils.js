// Persian label + badge colors for each reservation status (step)
export const STATUS = {
  CHECK_FOLLOW: { label: 'بررسی فالو', className: 'bg-stone-100 text-stone-700' },
  WAIT_FOLLOW: { label: 'منتظر فالو', className: 'bg-orange-100 text-orange-800' },
  WAIT_NAME: { label: 'منتظر نام', className: 'bg-sky-100 text-sky-800' },
  WAIT_COUNT: { label: 'منتظر تعداد', className: 'bg-sky-100 text-sky-800' },
  WAIT_RECEIPT: { label: 'منتظر رسید', className: 'bg-amber-100 text-amber-800' },
  PENDING_APPROVAL: { label: 'بررسی رسید', className: 'bg-violet-100 text-violet-800' },
  APPROVED: { label: 'تأیید شده', className: 'bg-green-100 text-green-800' },
  CANCELLED: { label: 'لغو شده', className: 'bg-red-100 text-red-800' },
  EXPIRED: { label: 'منقضی', className: 'bg-stone-200 text-stone-700' },
};

// 8400000 -> "8,400,000"
export const toman = (n) => (n || n === 0 ? Number(n).toLocaleString('en-US') : '—');

// Same, with Persian digits: 8400000 -> "۸٬۴۰۰٬۰۰۰"
export const faNum = (n) => (n || n === 0 ? Number(n).toLocaleString('fa-IR') : '—');

// Date in Persian (Jalali) calendar, Tehran time. Example: "۳۰ آذر ۱۴۰۵، ۲۰:۰۰"
export const faDate = (d) =>
  d ? new Date(d).toLocaleString('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'medium', timeStyle: 'short' }) : '-';

export const faTime = (d) =>
  d ? new Date(d).toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }) : '-';
