import { Link, useLocation } from 'react-router';
import { buttonClass } from '../components/Button/buttonClass';
import styles from '../routes/Auth.module.css';
import { displayName, useAuth } from './auth';

/** Top-bar entry point: "Sign in" for guests, the user's avatar (linking to /account) once signed in. */
export function AccountButton() {
  const { state } = useAuth();
  const { pathname, search } = useLocation();
  if (state.status === 'loading') return null;

  if (state.status === 'guest') {
    if (pathname === '/signin' || pathname.startsWith('/auth/')) return null;
    return (
      <Link
        to={`/signin?next=${encodeURIComponent(pathname + search)}`}
        className={buttonClass('primary', 'sm')}
        data-testid="signin-link"
      >
        Sign in
      </Link>
    );
  }

  const name = displayName(state.user, state.profile);
  const avatar = state.profile?.avatar_url;
  return (
    <Link to="/account" aria-label={`Account: ${name}`} title={name} data-testid="account-link">
      <span className={styles.avatar}>
        {avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" /> : name.slice(0, 1).toUpperCase()}
      </span>
    </Link>
  );
}
