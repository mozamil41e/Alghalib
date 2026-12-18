import { useMemo, useState } from 'react';
import Button, { IconButton } from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Icon from '../components/Icon.jsx';
import EmptyState, { ErrorState, Skeleton } from '../components/EmptyState.jsx';
import { Page } from '../components/Layout.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { docsApi } from '../services/endpoints.js';
import { saveBlob } from '../utils/download.js';

const METHOD_STYLES = {
  GET: 'bg-status-progress-bg text-status-progress',
  POST: 'bg-status-completed-bg text-status-completed',
  PATCH: 'bg-status-draft-bg text-status-draft',
  DELETE: 'bg-status-cancelled-bg text-status-cancelled',
};
const ACCESS_STYLES = {
  public: 'bg-surface text-on-surface-variant border border-outline',
  user: 'bg-secondary text-on-secondary',
  admin: 'bg-primary text-on-primary',
};

/** توثيق الـ API للمدير: المحتوى من الخادم بعد الدخول، لا من ملفات الواجهة */
export default function DocsPage() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { data: ref, error, loading, reload } = useAsync(() => docsApi.get(), []);
  const [query, setQuery] = useState('');
  const [downloading, setDownloading] = useState(false);

  const groups = useMemo(() => {
    if (!ref) return [];
    const q = query.trim().toLowerCase();
    if (!q) return ref.groups;
    return ref.groups
      .map(g => ({
        ...g,
        endpoints: g.endpoints.filter(e =>
          [e.method, e.path, e.title.ar, e.title.en, e.description?.ar, e.description?.en, ...e.errors].some(s => s?.toLowerCase().includes(q))
        ),
      }))
      .filter(g => g.endpoints.length);
  }, [ref, query]);

  async function downloadPostman() {
    setDownloading(true);
    try {
      saveBlob(await docsApi.postman(), 'Alghalib-Postman-Collection.json');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  }

  async function copy(text) {
    await navigator.clipboard?.writeText(text);
    toast.success(t('docs.copied'));
  }

  if (error) {
    return (
      <Page wide>
        <ErrorState error={error} onRetry={reload} retryLabel={t('common.retry')} />
      </Page>
    );
  }
  if (loading) {
    return (
      <Page wide>
        <div className="flex flex-col gap-lg" aria-busy="true">
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </Page>
    );
  }

  return (
    <Page wide>
      <header className="mb-2xl flex flex-wrap items-start justify-between gap-lg">
        <div>
          <h1 className="text-h1 font-bold">{t('docs.title')}</h1>
          <p className="text-body text-on-surface-variant">{t('docs.subtitle', { version: ref.version })}</p>
        </div>
        <Button icon="download" loading={downloading} onClick={downloadPostman}>
          {t('docs.postman')}
        </Button>
      </header>

      <div className="grid gap-2xl lg:grid-cols-[220px_1fr]">
        {/* فهرس */}
        <nav aria-label={t('docs.contents')} className="no-print hidden lg:block">
          <ul className="sticky top-lg flex flex-col gap-xs text-label">
            <li>
              <a href="#guide" className="block rounded-md px-md py-sm hover:bg-surface-container">{t('docs.guide')}</a>
            </li>
            {ref.groups.map(g => (
              <li key={g.id}>
                <a href={`#group-${g.id}`} className="block rounded-md px-md py-sm hover:bg-surface-container">{g.title[lang]}</a>
              </li>
            ))}
            <li>
              <a href="#errors" className="block rounded-md px-md py-sm hover:bg-surface-container">{t('docs.errors')}</a>
            </li>
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-2xl">
          <Card className="flex flex-wrap items-center gap-md p-lg">
            <span className="text-label font-semibold">{t('docs.baseUrl')}</span>
            <code className="ltr min-w-0 flex-1 truncate rounded-md bg-surface px-md py-sm font-mono text-label">{ref.base_url}</code>
            <IconButton icon="content_copy" label={t('docs.copy')} onClick={() => copy(ref.base_url)} />
          </Card>

          <section id="guide" className="flex scroll-mt-lg flex-col gap-md">
            <h2 className="text-h2 font-bold">{t('docs.guide')}</h2>
            <div className="grid gap-md md:grid-cols-2">
              {ref.guide.map(section => (
                <Card key={section.title.en} className="p-lg">
                  <h3 className="mb-sm text-title font-semibold">{section.title[lang]}</h3>
                  <ul className="flex list-disc flex-col gap-xs ps-lg text-body text-on-surface-variant">
                    {section.points.map(p => (
                      <li key={p.en}>{p[lang]}</li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </section>

          <label className="no-print relative block">
            <span className="sr-only">{t('docs.search')}</span>
            <Icon name="search" className="pointer-events-none absolute inset-y-0 start-lg my-auto text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t('docs.searchPlaceholder')}
              className="min-h-12 w-full rounded-md border border-outline bg-surface-container ps-[48px] pe-lg text-body outline-none focus:border-gold focus:ring-1 focus:ring-gold"
            />
          </label>

          {groups.length === 0 && <EmptyState icon="search_off" title={t('docs.noResults')} />}

          {groups.map(group => (
            <section key={group.id} id={`group-${group.id}`} className="flex scroll-mt-lg flex-col gap-md">
              <h2 className="text-h2 font-bold">{group.title[lang]}</h2>
              {group.endpoints.map(endpoint => (
                <Endpoint key={endpoint.id} endpoint={endpoint} />
              ))}
            </section>
          ))}

          <section id="errors" className="flex scroll-mt-lg flex-col gap-md">
            <h2 className="text-h2 font-bold">{t('docs.errors')}</h2>
            <p className="text-body text-on-surface-variant">{t('docs.errorsIntro')}</p>
            <Card className="overflow-x-auto">
              <table className="w-full text-body">
                <thead className="bg-surface text-label">
                  <tr>
                    <th scope="col" className="p-md text-start">code</th>
                    <th scope="col" className="p-md text-start">HTTP</th>
                    <th scope="col" className="p-md text-start">{t('docs.message')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {ref.errors.map(e => (
                    <tr key={e.code} id={`error-${e.code}`}>
                      <td className="ltr p-md font-mono text-caption font-semibold">{e.code}</td>
                      <td className="ltr p-md">{e.status}</td>
                      <td className="p-md text-on-surface-variant">{e.message[lang]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <h3 className="text-title font-semibold">{t('docs.fieldErrors')}</h3>
            <Card className="overflow-x-auto">
              <table className="w-full text-body">
                <tbody className="divide-y divide-outline">
                  {ref.field_errors.map(e => (
                    <tr key={e.code}>
                      <td className="ltr p-md font-mono text-caption font-semibold">{e.code}</td>
                      <td className="p-md text-on-surface-variant">{e.message[lang]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </section>
        </div>
      </div>
    </Page>
  );
}

function Endpoint({ endpoint }) {
  const { t, lang } = useI18n();
  const fieldGroups = [
    ['docs.params', endpoint.params],
    ['docs.query', endpoint.query],
    ['docs.body', endpoint.body],
  ].filter(([, list]) => list.length);

  return (
    <Card as="details" className="group overflow-hidden">
      <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-md px-lg py-md hover:bg-surface [&::-webkit-details-marker]:hidden">
        <span className={`ltr w-16 rounded-md py-[2px] text-center font-mono text-caption font-bold ${METHOD_STYLES[endpoint.method]}`}>{endpoint.method}</span>
        <code className="ltr font-mono text-label font-semibold">{endpoint.path}</code>
        <span className="min-w-0 flex-1 text-body text-on-surface-variant">{endpoint.title[lang]}</span>
        <span className={`rounded-full px-md py-[2px] text-caption font-semibold ${ACCESS_STYLES[endpoint.access]}`}>{t(`docs.access.${endpoint.access}`)}</span>
        <Icon name="keyboard_arrow_down" className="text-on-surface-variant transition group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-lg border-t border-outline p-lg">
        {endpoint.description && <p className="text-body">{endpoint.description[lang]}</p>}

        {fieldGroups.map(([key, list]) => (
          <div key={key}>
            <h4 className="mb-sm text-label font-semibold">{t(key)}</h4>
            <div className="overflow-x-auto rounded-md border border-outline">
              <table className="w-full text-body">
                <tbody className="divide-y divide-outline">
                  {list.map(f => (
                    <tr key={f.name}>
                      <td className="ltr w-44 p-md align-top font-mono text-caption font-semibold">
                        {f.name}
                        {f.required && <span className="text-error"> *</span>}
                      </td>
                      <td className="ltr w-28 p-md align-top font-mono text-caption text-on-surface-variant">{f.type}</td>
                      <td className="p-md text-on-surface-variant">{f.note[lang]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

        <div className="grid gap-lg xl:grid-cols-2">
          {endpoint.example && <Json title={t('docs.exampleRequest')} value={endpoint.example} />}
          {endpoint.response && <Json title={t('docs.exampleResponse')} value={endpoint.response} />}
        </div>

        {endpoint.errors.length > 0 && (
          <div>
            <h4 className="mb-sm text-label font-semibold">{t('docs.possibleErrors')}</h4>
            <ul className="flex flex-wrap gap-sm">
              {endpoint.errors.map(code => (
                <li key={code}>
                  <a href={`#error-${code}`} className="ltr inline-block rounded-full border border-outline bg-surface px-md py-[2px] font-mono text-caption hover:border-on-surface-variant">
                    {code}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}

function Json({ title, value }) {
  return (
    <div className="min-w-0">
      <h4 className="mb-sm text-label font-semibold">{title}</h4>
      <pre dir="ltr" className="max-h-96 overflow-auto rounded-md bg-primary p-lg font-mono text-caption text-on-primary">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
