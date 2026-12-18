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
