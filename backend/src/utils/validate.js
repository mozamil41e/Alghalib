import ApiError from './ApiError.js';

/**
 * تحقق عام بمخطط بسيط. الحقول غير المعرّفة في المخطط تُهمَل، والنصوص تُقصّ.
 *
 * قواعد الحقل:
 *   type: 'string' | 'boolean' | 'integer' | 'array'
 *   required, min, max (طول النص أو عدد عناصر المصفوفة أو قيمة العدد الصحيح)
 *   maxBytes (لكلمة المرور: bcrypt يقرأ 72 بايت فقط)
 *   trim: false (لكلمات المرور)
 *   nullable: نص فارغ أو null يصبح null
 *   enum: [...]، pattern: RegExp
 *   normalize: fn(value) => القيمة المطبّعة، أو null إن كانت الصيغة خاطئة
 *   of: مخطط عناصر المصفوفة (كائنات)
 *   default: قيمة عند الغياب
 *
 * @returns {{ value: object, errors: Array<{field, code, params?}> }}
 */
export function check(schema, input, { partial = false, prefix = '' } = {}) {
  const value = {};
  const errors = [];

  if (input === undefined || input === null) input = {};
  if (typeof input !== 'object' || Array.isArray(input)) {
    return { value, errors: [{ field: prefix || 'body', code: 'INVALID_TYPE' }] };
  }

  for (const [key, rule] of Object.entries(schema)) {
    const field = prefix ? `${prefix}.${key}` : key;
    let v = input[key];

    if (typeof v === 'string' && rule.type === 'string' && rule.trim !== false) v = v.trim();

    if (v === undefined || v === null || v === '') {
      if (v !== undefined && rule.nullable) {
        value[key] = null; // مسح قيمة اختيارية
      } else if (rule.required && (!partial || v !== undefined)) {
        // مطلوب عند الإنشاء، وإرساله فارغاً في التعديل خطأ أيضاً
        errors.push({ field, code: 'REQUIRED' });
      } else if (!partial && rule.default !== undefined) {
        value[key] = rule.default;
      }
      continue;
    }

    const error = checkValue(rule, v, field);
    if (error) {
      errors.push(...(Array.isArray(error) ? error : [error]));
      continue;
    }

    if (rule.type === 'array') {
      const items = [];
      v.forEach((element, i) => {
        const res = check(rule.of, element, { prefix: `${field}[${i}]` });
        errors.push(...res.errors);
        items.push(res.value);
      });
      value[key] = items;
    } else if (rule.type === 'integer') {
      value[key] = Number(v);
    } else if (rule.normalize) {
      const normalized = rule.normalize(v);
      if (normalized === null) errors.push({ field, code: 'INVALID_FORMAT' });
      else value[key] = normalized;
    } else {
      value[key] = v;
    }
  }

  return { value, errors };
}

function checkValue(rule, v, field) {
  switch (rule.type) {
    case 'string':
      if (typeof v !== 'string') return { field, code: 'INVALID_TYPE' };
      if (rule.min !== undefined && [...v].length < rule.min) {
        return { field, code: 'TOO_SHORT', params: { min: rule.min } };
      }
      if (rule.max !== undefined && [...v].length > rule.max) {
        return { field, code: 'TOO_LONG', params: { max: rule.max } };
      }
      if (rule.maxBytes !== undefined && Buffer.byteLength(v, 'utf8') > rule.maxBytes) {
        return { field, code: 'TOO_LONG', params: { max: rule.maxBytes } };
      }
      if (rule.enum && !rule.enum.includes(v)) {
        return { field, code: 'INVALID_VALUE', params: { allowed: rule.enum.join(', ') } };
      }
      if (rule.pattern && !rule.pattern.test(v)) return { field, code: 'INVALID_FORMAT' };
      return null;
    case 'boolean':
      return typeof v === 'boolean' ? null : { field, code: 'INVALID_TYPE' };
    case 'integer': {
      const n = typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v;
      if (!Number.isSafeInteger(n)) return { field, code: 'INVALID_TYPE' };
      if (rule.min !== undefined && n < rule.min) return { field, code: 'INVALID_VALUE', params: { allowed: `≥ ${rule.min}` } };
      if (rule.max !== undefined && n > rule.max) return { field, code: 'TOO_MANY', params: { max: rule.max } };
      return null;
    }
    case 'array':
      if (!Array.isArray(v)) return { field, code: 'INVALID_TYPE' };
      if (rule.max !== undefined && v.length > rule.max) return { field, code: 'TOO_MANY', params: { max: rule.max } };
      return null;
    default:
      throw new Error(`Unknown rule type "${rule.type}" for ${field}`);
  }
}

/**
 * وسيط يتحقق من req.body ويستبدله بالقيم المنظّفة.
 * partial: للتعديل (لا حقول مطلوبة). atLeastOne: يرفض جسماً بلا أي حقل معروف (NO_FIELDS).
 */
export function validateBody(schema, { partial = false, atLeastOne = false } = {}) {
  return (req, res, next) => {
    const { value, errors } = check(schema, req.body, { partial });
    if (errors.length > 0) return next(ApiError.validation(errors));
    if (atLeastOne && Object.keys(value).length === 0) return next(ApiError.badRequest('NO_FIELDS'));
    req.body = value;
    next();
  };
}

/** وسيط يتحقق من req.query ويضع القيم في req.filters (req.query للقراءة فقط في Express 5) */
export function validateQuery(schema) {
  return (req, res, next) => {
    const { value, errors } = check(schema, req.query, {});
    if (errors.length > 0) return next(ApiError.validation(errors));
    req.filters = value;
    next();
  };
}

const MAX_ID = 4294967295; // INT UNSIGNED

/** وسيط يتحقق من معرّفات المسار ويضعها أعداداً في req.ids */
export function validateIds(...names) {
  return (req, res, next) => {
    req.ids = req.ids ?? {};
    for (const name of names) {
      const raw = req.params[name];
      const n = /^[1-9]\d{0,9}$/.test(raw ?? '') ? Number(raw) : NaN;
      if (!(n <= MAX_ID)) return next(ApiError.badRequest('INVALID_ID'));
      req.ids[name] = n;
    }
    next();
  };
}

const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;

/** يحوّل الأرقام العربية-الهندية (٠١٢ و۰۱۲) إلى 012 */
export function toLatinDigits(s) {
  return s.replace(ARABIC_DIGITS, d => String(d.charCodeAt(0) & 0xf));
}

/**
 * جوال سعودي: يقبل 5XXXXXXXX و05XXXXXXXX و9665XXXXXXXX و+9665XXXXXXXX و009665XXXXXXXX،
 * مع مسافات أو شرطات، ويرجع +9665XXXXXXXX، أو null إن لم يكن جوالاً سعودياً.
 */
export function normalizeSaudiMobile(input) {
  const compact = toLatinDigits(input).replace(/[\s\-()]/g, '');
  const m = /^(?:\+966|00966|966|0)?(5\d{8})$/.exec(compact);
  return m ? `+966${m[1]}` : null;
}

/** يهرّب محارف LIKE (% و_ و\) في نص البحث */
export function escapeLike(s) {
  return s.replace(/[\\%_]/g, ch => `\\${ch}`);
}
