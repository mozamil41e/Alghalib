import ar from './ar.json';
import en from './en.json';

// حالة اللغة خارج React: يقرؤها عميل الـ API (Accept-Language) والسياق معاً
export const dictionaries = { ar, en };
export const LANGUAGES = ['ar', 'en'];
const STORAGE_KEY = 'alghalib.lang';

const listeners = new Set();
let current = readSaved();

function readSaved() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(saved) ? saved : 'ar';
  } catch {
    return 'ar';
  }
}

export const getLang = () => current;
export const getDir = (lang = current) => (lang === 'ar' ? 'rtl' : 'ltr');

export function applyToDocument(lang = current) {
  document.documentElement.lang = lang;
  document.documentElement.dir = getDir(lang);
}

export function setLang(lang) {
  if (!LANGUAGES.includes(lang) || lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // التخزين غير متاح: اللغة تبقى لهذه الجلسة فقط
  }
  applyToDocument(lang);
  listeners.forEach(fn => fn());
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const pluralRules = {};

/**
 * يترجم مفتاحاً مثل "orders.title" ويعوّض {param}.
 * القيمة قد تكون صيغ جمع { zero, one, two, few, many, other } تُختار بـ params.count.
 */
export function translate(key, params = {}, lang = current) {
  let value = lookup(dictionaries[lang], key) ?? lookup(dictionaries.ar, key);
  if (value === undefined) return key;
  if (typeof value === 'object') {
    pluralRules[lang] ??= new Intl.PluralRules(lang);
    const count = Number(params.count ?? 0);
    value = (count === 0 && value.zero) || value[pluralRules[lang].select(count)] || value.other;
  }
  return value.replace(/\{(\w+)\}/g, (_, name) => (params[name] ?? `{${name}}`).toString());
}

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

// للاختبارات فقط
export function __resetLang(lang = 'ar') {
  current = lang;
  applyToDocument(lang);
}
