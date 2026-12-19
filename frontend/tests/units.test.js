import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import ar from '../src/i18n/ar.json';
import en from '../src/i18n/en.json';
import { translate } from '../src/i18n/i18n.js';
import { ICONS } from '../src/components/icons.generated.js';
import { displayPhone, digitsOnly, localDigits, phoneInput, whatsappLink } from '../src/utils/phone.js';
import { canChangeStatus, canEditOrder, canReopen, completeBlockReason } from '../src/utils/permissions.js';
import { normalizeError } from '../src/services/api.js';
import { initials } from '../src/utils/format.js';
import { reportSummary } from '../src/utils/report.js';
import { pageList } from '../src/components/Pagination.jsx';

const SRC = path.resolve(import.meta.dirname, '../src');
const sources = () =>
  fs
    .readdirSync(SRC, { recursive: true })
    .filter(f => /\.(jsx?|mjs)$/.test(f) && !f.includes('icons.generated'))
    .map(f => fs.readFileSync(path.join(SRC, f), 'utf8'))
    .join('\n');

/** المفاتيح النهائية؛ صيغ الجمع (كائن فيه other) مفتاح واحد */
function keys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && !('other' in v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]
  );
}

describe('translations', () => {
  it('have the same keys in Arabic and English', () => {
    expect(keys(en).sort()).toEqual(keys(ar).sort());
  });

  it('contain every key the code uses', () => {
    const used = new Set([...sources().matchAll(/\bt\(\s*'([a-zA-Z]+\.[a-zA-Z0-9_.]+)'/g)].map(m => m[1]));
    const all = new Set(keys(ar));
    expect([...used].filter(k => !all.has(k))).toEqual([]);
  });

  it('use Arabic plural forms', () => {
    const t = count => translate('orders.itemsCount', { count }, 'ar');
    expect([0, 1, 2, 3, 11, 100].map(t)).toEqual(['بلا بنود', 'بند واحد', 'بندان', '3 بنود', '11 بنداً', '100 بند']);
    expect(translate('orders.itemsCount', { count: 2 }, 'en')).toBe('2 items');
  });
});

describe('icons', () => {
  it('are generated for every name the code uses', () => {
    const used = new Set([...sources().matchAll(/(?:name|icon)(?:=|: )["'{]?'?([a-z_]{3,})["']/g)].map(m => m[1]));
    for (const extra of ['arrow_back', 'arrow_forward', 'chevron_left', 'chevron_right', 'error', 'check_circle', 'wifi_off', 'visibility', 'visibility_off', 'inbox']) {
      used.add(extra);
    }
    expect([...used].filter(n => !ICONS[n])).toEqual([]);
  });
});

describe('phone helpers', () => {
  it('format Saudi mobiles', () => {
    expect(localDigits('+966551234567')).toBe('551234567');
    expect(displayPhone('+966551234567')).toBe('+966 55 123 4567');
    expect(digitsOnly('٠٥٥ ١٢٣-٤٥٦٧')).toBe('0551234567');
    expect(whatsappLink('+966551234567', 'مرحبا')).toBe('https://wa.me/966551234567?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7');
  });
});

describe('permissions (same rules as the server)', () => {
  const mech = { id: 2, role: 'mechanic' };
  const boss = { id: 1, role: 'admin' };
  const open = { created_by: 2, status: 'in_progress', items_count: 0 };
  const closed = { ...open, status: 'completed' };
  const others = { ...open, created_by: 9 };

  it('apply to mechanics and admins', () => {
    expect(canEditOrder(mech, open)).toBe(true);
    expect(canEditOrder(mech, closed)).toBe(false);
    expect(canEditOrder(mech, others)).toBe(false);
    expect(canEditOrder(boss, closed)).toBe(true);
    expect(canChangeStatus(mech, closed)).toBe(false);
    expect(canReopen(mech, closed)).toBe(false);
    expect(canReopen(boss, closed)).toBe(true);
    expect(completeBlockReason(open)).toBe('details.completeNeedsItem');
    expect(completeBlockReason({ ...open, items_count: 1 })).toBeNull();
  });
});

describe('errors and formatting', () => {
  it('normalizes API and network errors', () => {
    const apiError = normalizeError({
      response: {
        status: 400,
        data: { code: 'VALIDATION_ERROR', message: 'بيانات غير صحيحة', errors: [{ field: 'owner', code: 'REQUIRED', message: 'حقل اسم المالك مطلوب' }] },
      },
    });
    expect(apiError).toEqual({ status: 400, code: 'VALIDATION_ERROR', message: 'بيانات غير صحيحة', fieldErrors: { owner: 'حقل اسم المالك مطلوب' } });
    expect(normalizeError({ request: {} }).code).toBe('NETWORK_ERROR');
  });

  it('builds avatar initials from the first two words', () => {
    expect(initials('محمد علي الأحمد')).toBe('م ع');
  });
});

describe('whatsapp / share summary', () => {
  const t = (key, vars) => translate(key, vars, 'ar');
  const order = {
    owner: 'مازن',
    name_car: 'لكزس',
    number_car: 'HAR 2026',
    repair_number: 'WS-2026-00001',
    status: 'completed',
    created_at: '2026-12-18T10:00:00.000Z',
    description: 'صوت في المحرك',
    items: [{ item: 'تغيير زيت', description: null }],
  };

  it('includes the problem description before the items', () => {
    const text = reportSummary(order, null, t, 'ar');
    expect(text).toContain('وصف المشكلة: صوت في المحرك');
    expect(text.indexOf('وصف المشكلة')).toBeLessThan(text.indexOf('1. تغيير زيت'));
  });

  it('leaves the line out when there is no description', () => {
    expect(reportSummary({ ...order, description: null }, null, t, 'ar')).not.toContain('وصف المشكلة');
    expect(reportSummary({ ...order, description: '  ' }, null, t, 'ar')).not.toContain('وصف المشكلة');
  });
});

describe('pagination numbers', () => {
  it('shows every page up to 7', () => {
    expect(pageList(1, 1)).toEqual([1]);
    expect(pageList(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('keeps the first, the last and the pages around the current one', () => {
    expect(pageList(1, 20)).toEqual([1, 2, 3, 4, '…', 20]);
    expect(pageList(10, 20)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    expect(pageList(20, 20)).toEqual([1, '…', 17, 18, 19, 20]);
    expect(pageList(4, 20)).toEqual([1, 2, 3, 4, 5, '…', 20]);
  });
});

describe('phone field input', () => {
  it('keeps digits only, at most 9', () => {
    expect(phoneInput('5512345678')).toBe('551234567');
    expect(phoneInput('55 123-45a67')).toBe('551234567');
    expect(phoneInput('٥٥١٢٣٤٥٦٧')).toBe('551234567');
  });

  it('keeps the 9 local digits of a pasted full number', () => {
    expect(phoneInput('+966 55 123 4567')).toBe('551234567');
    expect(phoneInput('00966551234567')).toBe('551234567');
    expect(phoneInput('0551234567')).toBe('551234567');
    expect(phoneInput('05')).toBe('5');
  });
});
