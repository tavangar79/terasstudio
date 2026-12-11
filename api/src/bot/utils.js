// Small helper functions used by the bot.

// "۱۲" or "١٢" -> "12"
export function toEnglishDigits(value) {
  return String(value)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

// Make text easy to compare: "  YaLda۱ " -> "yalda1", Arabic ي/ك -> Persian ی/ک, no spaces
export function normalizeText(value) {
  return toEnglishDigits(value)
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s‌]+/g, '') // spaces and half-space
    .toLowerCase();
}

// 8400000 -> "8,400,000"
export function formatToman(number) {
  return Number(number).toLocaleString('en-US');
}

// fill('Hello {name}', { name: 'Ali' }) -> 'Hello Ali'
export function fill(template, vars = {}) {
  return template.replace(/\{(\w+)\}/g, (all, key) => (vars[key] !== undefined ? String(vars[key]) : all));
}
