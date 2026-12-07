import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@bookscial/auth-client';

function SessionLoading() {
  return <main className="auth-loading-screen" role="status">Restoring your reader sessionâ€¦</main>;
}

export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <SessionLoading />;
  if (!user) return <Navigate to="/home" replace />;
  return <Outlet />;
}

export function AdminRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <SessionLoading />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (user.role !== 'ADMIN') return <Navigate to="/home" replace />;
  return <Outlet />;
}

export function AdminLoginRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <SessionLoading />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <SessionLoading />;
  if (user) {
    const from = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from;
    const destination = from?.pathname?.startsWith('/') && !from.pathname.startsWith('//')
      ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
      : '/home';
    return <Navigate to={destination} replace />;
  }
  return <Outlet />;
}

