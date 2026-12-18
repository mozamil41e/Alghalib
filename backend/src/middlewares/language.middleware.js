import { pickLanguage } from '../i18n/messages.js';

/** يحدد لغة الرد من Accept-Language (العربية افتراضياً) */
export function language(req, res, next) {
  req.lang = pickLanguage(req.get('accept-language'));
  res.set('Content-Language', req.lang);
  res.vary('Accept-Language');
  next();
}
