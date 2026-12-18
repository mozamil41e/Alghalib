import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import { AdminRoute, ProtectedRoute } from './components/Guards.jsx';
import LoginPage from './pages/LoginPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import RepairCreatePage from './pages/RepairCreatePage.jsx';
import RepairDetailsPage from './pages/RepairDetailsPage.jsx';
import ReportPage from './pages/ReportPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import DocsPage from './pages/DocsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import UsersPage from './pages/admin/UsersPage.jsx';
import UserFormPage from './pages/admin/UserFormPage.jsx';
import SettingsPage from './pages/admin/SettingsPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        {/* صفحات بشريط التنقل */}
        <Route element={<Layout />}>
          <Route index element={<OrdersPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route element={<AdminRoute />}>
            <Route path="admin/users" element={<UsersPage />} />
            <Route path="admin/settings" element={<SettingsPage />} />
            <Route path="docs" element={<DocsPage />} />
          </Route>
        </Route>
        {/* صفحات بشريط علوي وزر رجوع */}
        <Route path="repairs/new" element={<RepairCreatePage />} />
        <Route path="repairs/:id" element={<RepairDetailsPage />} />
        <Route path="repairs/:id/report" element={<ReportPage />} />
        <Route element={<AdminRoute />}>
          <Route path="admin/users/new" element={<UserFormPage />} />
          <Route path="admin/users/:id" element={<UserFormPage key="edit" />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
