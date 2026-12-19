import { afterAll, describe, expect, it } from 'vitest';
import { fieldMessage, messages, pickLanguage, t } from '../src/i18n/messages.js';
import { check, escapeLike, normalizeSaudiMobile } from '../src/utils/validate.js';
import { corsOrigins, validateEnv } from '../src/config/env.js';
import { migrate } from '../src/database/migrate.js';
import { migrations } from '../src/database/migrations/index.js';
import * as initial from '../src/database/migrations/001-initial.js';
import { ensureFirstAdmin } from '../src/database/first-admin.js';
import { pool, resetDb } from './helpers.js';

afterAll(() => pool.end());

describe('i18n', () => {
  it('has every key in both languages', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.ar).sort());
  });

  it('picks the language from Accept-Language', () => {
    expect(pickLanguage(undefined)).toBe('ar');
    expect(pickLanguage('')).toBe('ar');
    expect(pickLanguage('en-GB')).toBe('en');
    expect(pickLanguage('de, en;q=0.1')).toBe('en');
    expect(pickLanguage('en;q=0, ar')).toBe('ar');
    expect(pickLanguage('*')).toBe('ar');
  });

  it('fills parameters and falls back to Arabic, then to the key', () => {
    expect(t('en', 'ROUTE_NOT_FOUND', { method: 'GET', path: '/x' })).toBe('Route not found: GET /x');
    expect(t('fr', 'FORBIDDEN')).toBe(messages.ar.FORBIDDEN);
    expect(t('ar', 'NO_SUCH_KEY')).toBe('NO_SUCH_KEY');
  });

  it('builds field messages, preferring field-specific ones', () => {
    expect(fieldMessage('ar', { field: 'owner', code: 'REQUIRED' })).toBe('حقل اسم المالك مطلوب');
    expect(fieldMessage('en', { field: 'items[3].item', code: 'TOO_LONG', params: { max: 200 } })).toBe(
      'Item must be at most 200 characters'
    );
    expect(fieldMessage('en', { field: 'username', code: 'INVALID_FORMAT' })).toBe(
      'Username: English letters, digits and . _ - only'
    );
  });
});

describe('validation helpers', () => {
  it.each([
    ['551234567', '+966551234567'],
    ['0551234567', '+966551234567'],
    ['966551234567', '+966551234567'],
    ['+966551234567', '+966551234567'],
    ['00966551234567', '+966551234567'],
    ['055 123 4567', '+966551234567'],
    ['۰۵۵۱۲۳۴۵۶۷', '+966551234567'],
    ['0451234567', null],
    ['05512345678', null],
    ['+971501234567', null],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeSaudiMobile(input)).toBe(expected);
  });

  it('escapes LIKE wildcards', () => {
    expect(escapeLike('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });

  it('trims strings but not passwords, and drops unknown fields', () => {
    const schema = { name: { type: 'string', max: 5 }, password: { type: 'string', trim: false } };
    const { value, errors } = check(schema, { name: '  abc ', password: ' p ', extra: 1 });
    expect(errors).toEqual([]);
    expect(value).toEqual({ name: 'abc', password: ' p ' });
  });

  it('counts characters, not UTF-16 units', () => {
    const { errors } = check({ s: { type: 'string', max: 2 } }, { s: '🔧🔧' });
    expect(errors).toEqual([]);
  });

  it('partial mode skips missing required fields but rejects empty ones', () => {
    const schema = { a: { type: 'string', required: true }, b: { type: 'string', nullable: true } };
    expect(check(schema, {}, { partial: true })).toEqual({ value: {}, errors: [] });
    expect(check(schema, { a: '', b: '' }, { partial: true })).toEqual({
      value: { b: null },
      errors: [{ field: 'a', code: 'REQUIRED' }],
    });
  });
});

describe('environment', () => {
  const good = { DB_HOST: 'h', DB_USER: 'u', DB_NAME: 'd', JWT_SECRET: 'x'.repeat(32) };

  it('accepts a complete environment', () => {
    expect(validateEnv(good)).toEqual([]);
  });

  it('lists every problem without printing values', () => {
    const problems = validateEnv({ JWT_SECRET: 'short-secret', TRUST_PROXY: 'yes', PORT: 'abc' });
    expect(problems).toEqual([
      'DB_HOST is missing',
      'DB_USER is missing',
      'DB_NAME is missing',
      'JWT_SECRET must be at least 32 characters',
      'TRUST_PROXY must be a whole number (count of proxies in front of the app)',
      'PORT must be a number',
    ]);
    expect(problems.join(' ')).not.toContain('short-secret');
  });

  it('allows the Vite origin locally and nothing extra in production', () => {
    expect(corsOrigins({ NODE_ENV: 'development' })).toContain('http://localhost:5173');
    expect(corsOrigins({ NODE_ENV: 'production' })).toEqual([]);
    expect(corsOrigins({ CORS_ORIGINS: 'https://a.example, https://b.example' })).toEqual([
      'https://a.example',
      'https://b.example',
    ]);
  });
});

describe('migrations', () => {
  it('are recorded and do not run twice', async () => {
    const conn = await pool.getConnection();
    try {
      expect(await migrate(conn, { logger: {} })).toEqual([]);
      const [rows] = await conn.query('SELECT name FROM schema_migrations ORDER BY name');
      expect(rows.map(r => r.name)).toEqual(migrations.map(m => m.name));
    } finally {
      conn.release();
    }
  });

  it('add the list indexes (002) and drop the status index they replace', async () => {
    const [rows] = await pool.query(
      "SELECT DISTINCT INDEX_NAME AS name FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'repair_orders'"
    );
    const names = rows.map(r => r.name);
    expect(names).toEqual(
      expect.arrayContaining(['idx_repair_orders_created_search', 'idx_repair_orders_status_created', 'idx_repair_orders_creator_status'])
    );
    expect(names).not.toContain('idx_repair_orders_status');
  });

  it('refuse to build over legacy v1 tables', async () => {
    const fakeConn = { query: async () => [[{ name: 'users' }, { name: 'repair_items' }]] };
    await expect(initial.up(fakeConn)).rejects.toThrow(/Legacy tables found \(users, repair_items\)/);
  });

  it('use one-row workshop settings', async () => {
    await expect(pool.query("INSERT INTO workshop_settings (id, name) VALUES (2, 'x')")).rejects.toThrow();
  });
});

describe('first admin', () => {
  const env = { ADMIN_NAME: 'مدير الورشة', ADMIN_USERNAME: 'owner', ADMIN_PASSWORD: 'secret123' };
  const quiet = {};

  it('is created only when there are no users', async () => {
    await resetDb();
    const conn = await pool.getConnection();
    try {
      expect(await ensureFirstAdmin(conn, {}, quiet)).toBe('skipped');
      expect(await ensureFirstAdmin(conn, env, quiet)).toBe('created');
      expect(await ensureFirstAdmin(conn, env, quiet)).toBe('exists');
      const [rows] = await conn.query('SELECT username, role, is_active FROM users');
      expect(rows).toEqual([{ username: 'owner', role: 'admin', is_active: 1 }]);
    } finally {
      conn.release();
    }
  });

  it('refuses invalid values', async () => {
    await resetDb();
    const conn = await pool.getConnection();
    try {
      await expect(ensureFirstAdmin(conn, { ...env, ADMIN_PASSWORD: '123' }, quiet)).rejects.toThrow(
        /ADMIN_PASSWORD must be 6-72 characters/
      );
    } finally {
      conn.release();
    }
  });
});
