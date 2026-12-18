// تقويم ميلادي وأرقام لاتينية في اللغتين (كما في التصميم)
const LOCALES = { ar: 'ar-SA-u-ca-gregory-nu-latn', en: 'en-GB' };

export function formatDate(value, lang, { time = true } = {}) {
  if (!value) return '';
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  if (time) Object.assign(options, { hour: 'numeric', minute: '2-digit' });
  return new Intl.DateTimeFormat(LOCALES[lang] ?? LOCALES.ar, options).format(new Date(value));
}

/** الحرفان الأولان من أول كلمتين: "محمد علي" → "م ع" */
export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => [...word][0] ?? '')
    .join(' ');
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] ?? '';

/** مفتاح التحية حسب الوقت */
export const greetingKey = (date = new Date()) => (date.getHours() < 12 ? 'orders.greetingMorning' : 'orders.greetingEvening');
