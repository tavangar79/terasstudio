// Printable table of reservations, used for "PDF export".
// It is hidden on screen and is the ONLY thing shown when printing (see .print-area in style.css).
// The browser's print dialog -> "Save as PDF" makes the file. We use the browser (not a JS PDF
// library) because it renders Persian letters and RTL correctly.
//
// <PrintReservations list={list} filters="شب اول · تأیید شده" />  then call window.print()
import { createPortal } from 'react-dom';
import { STATUS, faDate, faNum, toman } from '@/utils';

export default function PrintReservations({ list, filters }) {
  const people = list.reduce((sum, r) => sum + (r.peopleCount || 0), 0);
  const total = list.reduce((sum, r) => sum + (r.totalPrice || 0), 0);

  // Rendered straight into <body>, so the print CSS can hide everything else
  return createPortal(
    <div className="print-area text-xs text-black">
      <h1 className="text-lg font-bold">terasstudio · رزروها</h1>
      <p className="mb-3">
        {filters} · {faNum(list.length)} رزرو · چاپ: {faDate(new Date())}
      </p>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-stone-100">
            {['#', 'کد', 'نام', 'اینستاگرام', 'شب', 'نفرات', 'مبلغ (تومان)', 'مرحله', 'ورود', 'آخرین تغییر'].map((h) => (
              <th key={h} className="border border-stone-400 px-1.5 py-1 text-start font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((r, i) => (
            <tr key={r._id} className="break-inside-avoid">
              <td className="tabular border border-stone-400 px-1.5 py-1">{faNum(i + 1)}</td>
              <td className="border border-stone-400 px-1.5 py-1 font-mono">{r.code}</td>
              <td className="border border-stone-400 px-1.5 py-1">{r.name || '—'}</td>
              <td dir="ltr" className="border border-stone-400 px-1.5 py-1 text-right">
                {r.username ? `@${r.username}` : r.igUserId}
              </td>
              <td className="border border-stone-400 px-1.5 py-1">{r.night?.title}</td>
              <td className="tabular border border-stone-400 px-1.5 py-1 text-center">{faNum(r.peopleCount)}</td>
              <td className="tabular border border-stone-400 px-1.5 py-1">{toman(r.totalPrice)}</td>
              <td className="border border-stone-400 px-1.5 py-1">{STATUS[r.status]?.label || r.status}</td>
              <td className="tabular border border-stone-400 px-1.5 py-1 text-center">
                {r.status === 'APPROVED' ? `${faNum(r.arrivedCount)}/${faNum(r.peopleCount)}` : '—'}
              </td>
              <td className="border border-stone-400 px-1.5 py-1">{faDate(r.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-stone-100 font-bold">
            <td colSpan={5} className="border border-stone-400 px-1.5 py-1">
              جمع
            </td>
            <td className="tabular border border-stone-400 px-1.5 py-1 text-center">{faNum(people)}</td>
            <td className="tabular border border-stone-400 px-1.5 py-1">{toman(total)}</td>
            <td colSpan={3} className="border border-stone-400" />
          </tr>
        </tfoot>
      </table>
    </div>,
    document.body,
  );
}
