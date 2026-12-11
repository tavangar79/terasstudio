// All messages the bot sends. {something} is replaced with real values.
// Admin can change any of these in the panel (Settings page). If not changed, these defaults are used.
import { getSettings } from '../models/Settings.js';
import { fill } from './utils.js';

export const DEFAULT_TEXTS = {
  notFollowing: 'برای رزرو یلدا، اول پیج ما رو فالو کنید 🙏\nبعد از فالو، روی دکمه زیر بزنید.',
  stillNotFollowing: 'هنوز فالو شما رو نمی‌بینیم 🤔\nلطفاً پیج رو فالو کنید و دوباره دکمه رو بزنید.',
  followButton: 'فالو کردم ✅',
  askName: 'لطفاً نام و نام خانوادگی خود را بفرستید:',
  badName: 'لطفاً نام و نام خانوادگی را به صورت متن بفرستید.',
  askCount: '{name} عزیز، برای چند نفر رزرو می‌کنید؟\n(فقط عدد بفرستید، مثلاً 4)',
  badCount: 'لطفاً فقط یک عدد بین 1 تا {max} بفرستید.',
  notEnoughSeats: 'متأسفانه برای {night} فقط {left} جای خالی باقی مانده است.\nلطفاً تعداد کمتری بفرستید.',
  nightFull: 'متأسفانه ظرفیت {night} تکمیل شده است 🙏',
  payment:
    'مبلغ قابل پرداخت:\n{count} نفر × {price} تومان = {total} تومان\n\nشماره کارت:\n{card}\nبه نام: {owner}\n\nلطفاً بعد از واریز، عکس رسید را همین‌جا بفرستید.\n(مهلت ارسال رسید: {hours} ساعت)',
  askReceiptImage: 'لطفاً عکس رسید پرداخت را بفرستید 📸',
  receiptReceived: 'رسید شما دریافت شد ✅\nبعد از بررسی، بلیط (QR) برای شما ارسال می‌شود.\nکد رزرو: {code}',
  approved:
    'رزرو شما تأیید شد 🎉\n{night}\nنام: {name}\nتعداد: {count} نفر\nکد رزرو: {code}\n\nاین QR را هنگام ورود نشان دهید و آن را با کسی به اشتراک نگذارید.',
  rejected: 'متأسفانه رسید شما تأیید نشد ❌\nدلیل: {reason}\n\nبرای رزرو دوباره، کلمه {keyword} را بفرستید.',
  expired: 'مهلت ارسال رسید برای رزرو {code} تمام شد و رزرو لغو شد.\nبرای رزرو دوباره، کلمه {keyword} را بفرستید.',
};

// Get a text (custom one from settings if admin changed it) and fill the {values}
// await text('askCount', { name: 'Ali' })
export async function text(key, vars) {
  const settings = await getSettings();
  const template = settings.texts.get(key) || DEFAULT_TEXTS[key] || key;
  return fill(template, vars);
}
