import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { api, createUser, pool, resetDb } from './helpers.js';

beforeEach(resetDb);
afterAll(() => pool.end());

describe('request body', () => {
  it('malformed JSON is a 400, not a 500', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .set('Accept-Language', 'en')
      .send('{"username": "a",');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: 'INVALID_JSON', message: 'Malformed JSON body' });
  });

  it('a body over 100kb is a 413', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ username: 'a', password: 'x'.repeat(110 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('a JSON array body is a validation error', async () => {
    const res = await api().post('/api/v1/auth/login').send([1, 2]);
    expect(res.status).toBe(400);
    expect(res.body.errors[0]).toMatchObject({ field: 'body', code: 'INVALID_TYPE' });
  });
});

describe('unknown routes', () => {
  it('answer JSON 404 with the route in the message', async () => {
    const res = await api().get('/api/v1/nothing?x=1');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ code: 'ROUTE_NOT_FOUND', message: 'المسار غير موجود: GET /api/v1/nothing' });
  });
});

describe('headers', () => {
  it('sets security headers and hides Express', async () => {
    const res = await api().get('/api/v1/health');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers).not.toHaveProperty('x-powered-by');
  });

  it('CORS allows the Vite dev origin only', async () => {
    const allowed = await api().get('/api/v1/health').set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const denied = await api().get('/api/v1/health').set('Origin', 'https://evil.example');
    expect(denied.headers).not.toHaveProperty('access-control-allow-origin');

    const preflight = await api()
      .options('/api/v1/repairs')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-methods']).toContain('PATCH');
  });

  it('negotiates the language', async () => {
    for (const [header, lang] of [
      [undefined, 'ar'],
      ['en', 'en'],
      ['fr-FR, en;q=0.5', 'en'],
      ['fr', 'ar'],
      ['en;q=0.2, ar;q=0.9', 'ar'],
    ]) {
      const req = api().get('/api/v1/health');
      if (header) req.set('Accept-Language', header);
      const res = await req;
      expect(res.headers['content-language'], String(header)).toBe(lang);
    }
  });
});

describe('GET /api/v1/health', () => {
  it('reports the server and the database', async () => {
    const res = await api().get('/api/v1/health').set('Accept-Language', 'en');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Server is running',
      data: { status: 'ok', database: 'up', version: expect.any(String), time: expect.any(String) },
    });
  });
});

describe('rate limits', () => {
  it('blocks a username after 10 failed logins from one address, not other usernames', async () => {
    const app = createApp({ rateLimits: true });
    await createUser({ username: 'victim' });
    await createUser({ username: 'bystander' });

    for (let i = 0; i < 10; i++) {
      const res = await request(app).post('/api/v1/auth/login').send({ username: 'victim', password: 'wrong-pass' });
      expect(res.status).toBe(401);
    }
    const blocked = await request(app).post('/api/v1/auth/login').send({ username: 'Victim', password: 'secret123' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('LOGIN_RATE_LIMITED');

    const others = await request(app).post('/api/v1/auth/login').send({ username: 'bystander', password: 'secret123' });
    expect(others.status).toBe(200);
  });

  it('does not count successful logins', async () => {
    const app = createApp({ rateLimits: true });
    await createUser({ username: 'regular' });
    for (let i = 0; i < 12; i++) {
      const res = await request(app).post('/api/v1/auth/login').send({ username: 'regular', password: 'secret123' });
      expect(res.status).toBe(200);
    }
  });
});

describe('web app and docs', () => {
  let dir;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alghalib-dist-'));
    fs.mkdirSync(path.join(dir, 'assets'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>Alghalib</title>');
    fs.writeFileSync(path.join(dir, 'assets', 'app-abc123.js'), 'console.log(1)');
    return () => fs.rmSync(dir, { recursive: true, force: true });
  });

  it('serves the React build and falls back to index.html for app routes', async () => {
    const app = createApp({ frontendDir: dir });

    const page = await request(app).get('/repairs/15');
    expect(page.status).toBe(200);
    expect(page.headers['content-type']).toContain('text/html');
    expect(page.headers['cache-control']).toBe('no-cache');

    const asset = await request(app).get('/assets/app-abc123.js');
    expect(asset.headers['cache-control']).toContain('immutable');

    // الـ API لا يرجع إلى الواجهة
    const api404 = await request(app).get('/api/v1/unknown');
    expect(api404.status).toBe(404);
    expect(api404.body.code).toBe('ROUTE_NOT_FOUND');
    expect((await request(app).post('/somewhere')).status).toBe(404);
  });

  it('without a build, / describes the API', async () => {
    const app = createApp({ frontendDir: path.join(dir, 'missing') });
    const res = await request(app).get('/');
    expect(res.body).toMatchObject({ success: true, docs: '/docs', health: '/api/v1/health' });
  });

  it('serves the API docs and the Postman collection', async () => {
    const docs = await api().get('/docs');
    expect(docs.status).toBe(200);
    expect(docs.headers['content-type']).toContain('text/html');

    const collection = await api().get('/download');
    expect(collection.status).toBe(200);
    expect(collection.headers['content-disposition']).toContain('Alghalib-Postman-Collection.json');
  });
});
