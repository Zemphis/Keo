import { useCallback, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { safeNext, sendMagicLink, signInWithGoogle, verifyEmailCode } from '../auth/authApi';
import { useAuth } from '../auth/auth';
import { Captcha } from '../auth/Captcha';
import { captchaEnabled } from '../auth/captchaFrame';
import { isDesktop } from '../desktop/platform';
import { Button } from '../components/Button/Button';
import { Logo } from '../components/Logo/Logo';
import styles from './Auth.module.css';

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function SignIn() {
  const { state, configured } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'google' | 'email' | 'code' | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Desktop app: Google is open in the system browser. */
  const [inBrowser, setInBrowser] = useState(false);
  /** Turnstile's one-time token for the next code request; the frame is remounted (key) for a fresh one. */
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const onCaptchaError = useCallback((m: string) => setError(m), []);

  if (state.status === 'signed_in') return <Navigate to={next} replace />;

  const google = async () => {
    setError(null);
    setBusy('google');
    try {
      // In a browser this navigates away; in the desktop app Google opens in the system browser.
      if ((await signInWithGoogle(next)) === 'browser') {
        setInBrowser(true);
        setBusy(null);
      }
    } catch (e) {
      setError(message(e));
      setBusy(null);
    }
  };

  const sendLink = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy('email');
    try {
      await sendMagicLink(email.trim(), next, captchaToken ?? undefined);
      setSentTo(email.trim());
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
      // A token works once: get a new one for a retry or "Use a different email".
      if (captchaEnabled) {
        setCaptchaToken(null);
        setCaptchaKey((k) => k + 1);
      }
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!sentTo) return;
    setError(null);
    setBusy('code');
    try {
      await verifyEmailCode(sentTo, code.trim());
      // AuthProvider sees the new session; the Navigate above takes over.
    } catch (err) {
      setError(message(err));
      setBusy(null);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.panel} data-testid="signin">
        <div>
          <Logo height={40} className={styles.logo} />
          <h1 className={styles.heading}>Sign in to Keo</h1>
          <p className={styles.sub}>Save your progress and pick up where you left off on any device.</p>
        </div>

        {!configured && (
          <p className={styles.notice} data-testid="auth-unconfigured">
            Accounts aren&apos;t set up on this build yet. You can keep learning as a guest; progress stays on this
            device.
          </p>
        )}

        {inBrowser && !error && (
          <p className={styles.notice} role="status" data-testid="signin-in-browser">
            Continue in your browser. Once you&apos;ve chosen your Google account, your browser asks to open Keo, and
            you&apos;re signed in here.
          </p>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {sentTo ? (
          <form className={styles.form} onSubmit={verify}>
            <p className={styles.notice} role="status">
              We sent a sign-in link to <strong>{sentTo}</strong>. Open it{' '}
              {isDesktop ? 'on this computer' : 'in this browser'}, or enter the code from the email.
            </p>
            <label className={styles.label} htmlFor="otp">
              Code
            </label>
            <input
              id="otp"
              className={`${styles.input} ${styles.code}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              maxLength={10}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <Button type="submit" variant="primary" className={styles.full} disabled={busy !== null}>
              {busy === 'code' ? 'Checking…' : 'Sign in with code'}
            </Button>
            <p className={styles.foot}>
              Wrong address?{' '}
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => {
                  setSentTo(null);
                  setCode('');
                  setError(null);
                }}
              >
                Use a different email
              </button>
            </p>
          </form>
        ) : (
          <>
            <Button
              variant="secondary"
              className={styles.full}
              icon={<GoogleMark />}
              onClick={google}
              disabled={!configured || busy !== null}
            >
              {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
            </Button>

            <div className={styles.divider}>or</div>

            <form className={styles.form} onSubmit={sendLink}>
              <label className={styles.label} htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                className={styles.input}
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!configured}
              />
              {captchaEnabled && configured && (
                <Captcha key={captchaKey} onToken={setCaptchaToken} onError={onCaptchaError} />
              )}
              <Button
                type="submit"
                variant="primary"
                className={styles.full}
                disabled={!configured || busy !== null || (captchaEnabled && !captchaToken)}
              >
                {busy === 'email'
                  ? 'Sending…'
                  : captchaEnabled && !captchaToken
                    ? 'Checking you’re not a bot…'
                    : 'Email me a sign-in link'}
              </Button>
            </form>
          </>
        )}

        <p className={styles.foot}>
          <Link to={next}>Continue as guest</Link> · progress made as a guest moves to your account when you sign in.
        </p>
        <p className={styles.foot}>
          By signing in you agree to the <a href="https://zemphis.github.io/Keo/terms/">terms</a> and{' '}
          <a href="https://zemphis.github.io/Keo/privacy/">privacy policy</a>.
        </p>
      </div>
    </div>
  );
}
