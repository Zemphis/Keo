import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth';

/** Route guard for account-only pages: guests are sent to /signin and brought back afterwards. */
export function RequireAccount() {
  const { state } = useAuth();
  const location = useLocation();
  if (state.status === 'loading') return null;
  if (state.status === 'guest') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/signin?next=${next}`} replace />;
  }
  return <Outlet />;
}
