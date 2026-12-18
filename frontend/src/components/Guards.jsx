import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { FullScreenLoader } from './Spinner.jsx';
import ForbiddenPage from '../pages/ForbiddenPage.jsx';

/** للمسجّلين فقط: غيرهم إلى /login ثم يعودون إلى الصفحة نفسها */
export function ProtectedRoute() {
  const { status } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  if (status === 'checking') return <FullScreenLoader label={t('common.loading')} />;
  if (status !== 'signed-in') {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}

/** للمدير فقط (بعد ProtectedRoute) */
export function AdminRoute() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <ForbiddenPage />;
}
