// يبني مجموعة Postman (v2.1) من مرجع الـ API نفسه، فلا تختلف عن صفحة التوثيق.

const SAVE_TOKEN = [
  'const body = pm.response.json();',
  'if (body.success && body.data && body.data.token) {',
  "  pm.collectionVariables.set('token', body.data.token);",
  '}',
];

function toRequest(endpoint) {
  const segments = endpoint.path.split('/').filter(Boolean).map(s => (s.startsWith(':') ? `{{${s.slice(1)}}}` : s));
  const query = endpoint.query.map(q => ({ key: q.name, value: '', description: q.note.en, disabled: true }));
  const raw = `{{baseUrl}}/${segments.join('/')}${query.length ? `?${query.map(q => `${q.key}=`).join('&')}` : ''}`;

  const request = {
    method: endpoint.method,
    header: [],
    url: { raw, host: ['{{baseUrl}}'], path: segments, ...(query.length ? { query } : {}) },
    description: `${endpoint.title.en} — ${endpoint.title.ar}${endpoint.description ? `\n\n${endpoint.description.en}` : ''}\n\nAccess: ${endpoint.access}`,
  };
  if (endpoint.access === 'public') request.auth = { type: 'noauth' };
  if (endpoint.example) {
    request.header.push({ key: 'Content-Type', value: 'application/json' });
    request.body = { mode: 'raw', raw: JSON.stringify(endpoint.example, null, 2), options: { raw: { language: 'json' } } };
  }

  const item = { name: `${endpoint.method} ${endpoint.path} — ${endpoint.title.en}`, request };
  if (endpoint.id === 'login' || endpoint.id === 'change-password') {
    item.event = [{ listen: 'test', script: { type: 'text/javascript', exec: SAVE_TOKEN } }];
  }
  return item;
}

export function buildPostman(reference) {
  return {
    info: {
      name: `Alghalib API v${reference.version}`,
      description:
        'Run "POST /auth/login" first: it saves the token for every other request. Set the lang variable to ar or en.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] },
    event: [
      {
        listen: 'prerequest',
        script: { type: 'text/javascript', exec: ["pm.request.headers.upsert({ key: 'Accept-Language', value: pm.collectionVariables.get('lang') || 'ar' });"] },
      },
    ],
    variable: [
      { key: 'baseUrl', value: reference.base_url },
      { key: 'token', value: '' },
      { key: 'lang', value: 'ar' },
      { key: 'id', value: '1' },
      { key: 'itemId', value: '1' },
    ],
    item: reference.groups.map(group => ({
      name: `${group.title.en} — ${group.title.ar}`,
      item: group.endpoints.map(toRequest),
    })),
  };
}
