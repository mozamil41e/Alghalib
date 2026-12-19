// أرقام الواتساب: الخادم يحفظ +9665XXXXXXXX

/** الأرقام التسعة المحلية من رقم محفوظ: +966551234567 → 551234567 */
export function localDigits(stored = '') {
  const m = /(5\d{8})$/.exec(stored.replace(/\D/g, ''));
  return m ? m[1] : stored.replace(/\D/g, '');
}

/** للعرض: +966 55 123 4567 */
export function displayPhone(stored = '') {
  const d = localDigits(stored);
  return d.length === 9 ? `+966 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}` : stored;
}

/** رابط واتساب برسالة جاهزة */
export function whatsappLink(stored, text) {
  const number = stored.replace(/\D/g, '');
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** يحوّل الأرقام العربية-الهندية ويبقي الأرقام فقط */
export function digitsOnly(value) {
  return value.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) & 0xf)).replace(/\D/g, '');
}

/**
 * قيمة حقل الجوال أثناء الكتابة: أرقام فقط وحتى 9.
 * رقم ملصوق كاملاً (+966 55…، 00966…، 055…) يبقى منه الأرقام التسعة.
 */
export function phoneInput(value) {
  let d = digitsOnly(value);
  if (d.length > 9) d = d.replace(/^(00966|966|0)/, '');
  else if (d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 9);
}
