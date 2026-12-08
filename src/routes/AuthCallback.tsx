import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { takeNext } from '../auth/authApi';
import { useAuth } from '../auth/auth';
import { isDesktop } from '../desktop/platform';
import styles from './Auth.module.css';

/** Reads an error Supabase or Google put in the query string or hash, e.g. a cancelled consent screen. */
function redirectError(): string | null {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const raw =
    query.get('error_description') ?? hash.get('error_description') ?? query.get('error') ?? hash.get('error');
  return raw ? raw.replace(/\+/g, ' ') : null;
}

/**
 * Landing page for Google and the magic link. The Supabase client swaps `?code=` for a session by
 * itself on load; this page just waits for that and then goes where the user was headed.
 */
export default function AuthCallback() {
  const { state } = useAuth();
  const navigate = useNavigate();
  const [error] = useState(redirectError);
  // takeNext() clears what it reads, so only navigate once (StrictMode runs effects twice in dev).
  const done = useRef(false);

  useEffect(() => {
    if (state.status !== 'signed_in' || done.current) return;
    done.current = true;
    navigate(takeNext(), { replace: true });
  }, [state.status, navigate]);

  const failed = error ?? (state.status === 'guest' ? 'This sign-in link is invalid or has expired.' : null);

  return (
    <div className={styles.wrap}>
      <div className={styles.panel} data-testid="auth-callback">
        {failed ? (
          <>
            <h1 className={styles.heading}>Couldn&apos;t sign you in</h1>
            <p className={styles.error} role="alert">
              {failed}
            </p>
            <p className={styles.sub}>
              {isDesktop
                ? 'Email links only work on the computer you requested them from. If you opened the email elsewhere, use the code from the email instead.'
                : 'Magic links only work in the browser you requested them from. If you opened the email elsewhere, use the code from the email instead.'}
            </p>
            <Link to="/signin">Try again</Link>
          </>
        ) : (
          <p className={styles.sub} role="status">
            Signing you in…
          </p>
        )}
      </div>
    </div>
  );
}
