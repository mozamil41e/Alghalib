import { NavLink, Outlet, useNavigate } from 'react-router';
import Icon from './Icon.jsx';
import { IconButton } from './Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { backIcon } from '../utils/icons.js';

function navItems(isAdmin) {
  return isAdmin
    ? [
        { to: '/', icon: 'assignment', key: 'nav.orders', end: true },
        { to: '/admin/users', icon: 'group', key: 'nav.employees' },
        { to: '/admin/settings', icon: 'settings', key: 'nav.settings' },
        { to: '/account', icon: 'person', key: 'nav.account' },
      ]
    : [
        { to: '/', icon: 'assignment', key: 'nav.orders', end: true },
        { to: '/repairs/new', icon: 'add_circle', key: 'nav.newOrder' },
        { to: '/account', icon: 'person', key: 'nav.account' },
      ];
}

/** الإطار العام: شريط سفلي على الجوال، وقائمة جانبية للمدير على الشاشات الكبيرة */
export default function Layout() {
  const { isAdmin } = useAuth();
  const { t } = useI18n();
  const items = navItems(isAdmin);
  const desktopItems = isAdmin ? [...items.slice(0, 3), { to: '/docs', icon: 'menu_book', key: 'nav.docs' }, items[3]] : items;

  return (
    <div className={isAdmin ? 'lg:flex' : ''}>
      {isAdmin && (
        <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-2xl border-e border-outline bg-surface-container p-lg lg:flex">
          <div className="flex items-center gap-md px-sm pt-sm">
            <span className="flex size-10 items-center justify-center rounded-md bg-primary text-gold">
              <Icon name="car_repair" size={24} />
            </span>
            <span className="text-h2 font-bold">{t('app.name')}</span>
          </div>
          <nav aria-label={t('nav.label')} className="flex flex-col gap-xs">
            {desktopItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-md rounded-md px-md text-label font-semibold transition ${
                    isActive ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon name={item.icon} filled={isActive} className={isActive ? 'text-gold' : ''} size={24} />
                    {t(item.key)}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </aside>
      )}

      <div className="min-w-0 flex-1 pb-[76px] lg:pb-0">
        <Outlet />
      </div>

      <nav
        aria-label={t('nav.label')}
        className={`no-print fixed inset-x-0 bottom-0 z-30 border-t border-outline bg-surface-container pb-[env(safe-area-inset-bottom)] ${isAdmin ? 'lg:hidden' : 'lg:hidden'}`}
      >
        <ul className="mx-auto flex max-w-nav">
          {items.map(item => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-[64px] flex-col items-center justify-center gap-xs text-caption ${
                    isActive ? 'font-semibold text-on-surface' : 'text-on-surface-variant'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon name={item.icon} filled={isActive} className={isActive ? 'text-gold' : ''} size={24} />
                    {t(item.key)}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/** عرض المحتوى: ضيق لشاشات الميكانيكي، وأعرض للمدير */
export function Page({ wide = false, className = '', children }) {
  return <main className={`mx-auto w-full px-lg py-2xl ${wide ? 'max-w-6xl' : 'max-w-page'} ${className}`}>{children}</main>;
}

/** الشريط العلوي للصفحات الفرعية */
export function TopBar({ title, back = '/', trailing }) {
  const navigate = useNavigate();
  const { t, dir } = useI18n();
  return (
    <header className="no-print sticky top-[env(safe-area-inset-top)] z-20 border-b border-outline bg-surface-container">
      <div className="mx-auto flex min-h-[64px] max-w-6xl items-center gap-sm px-sm">
        <IconButton
          icon={backIcon(dir)}
          label={t('common.back')}
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(back))}
        />
        <h1 className="min-w-0 flex-1 truncate text-h2 font-bold">{title}</h1>
        {trailing && <div className="flex items-center gap-sm pe-sm">{trailing}</div>}
      </div>
    </header>
  );
}
