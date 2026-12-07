import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@bookscial/auth-client';
import LoginPage from '@bookscial/ui/LoginPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';

function AdminRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <main className="auth-loading-screen" role="status">Restoring your administrator session…</main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (user.role !== 'ADMIN') return <Navigate to="/login" replace />;
  return <Outlet />;
}

function AdminLoginRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <main className="auth-loading-screen" role="status">Restoring your administrator session…</main>;
  if (user?.role === 'ADMIN') return <Navigate to="/" replace />;
  return <LoginPage mode="login" adminAccess />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AdminLoginRoute />} />
        <Route element={<AdminRoute />}>
          <Route path="/" element={<AdminDashboardPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
