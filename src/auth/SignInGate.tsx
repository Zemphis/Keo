import { Link, useLocation } from 'react-router';
import { buttonClass } from '../components/Button/buttonClass';
import { Icon } from '../components/Icon/Icon';
import styles from '../routes/Auth.module.css';

/** Shown in place of content that guests can't open yet. */
export function SignInGate({ title }: { title: string }) {
  const { pathname } = useLocation();
  return (
    <div className={styles.gate} data-testid="signin-gate">
      <Icon name="lock" size={32} />
      <strong>Sign in to open {title}</strong>
      <span className={styles.sub}>
        Guests can try the first unit of each track. Sign in to keep going; anything you&apos;ve done so far comes with
        you.
      </span>
      <Link to={`/signin?next=${encodeURIComponent(pathname)}`} className={buttonClass('primary')}>
        Sign in
      </Link>
    </div>
  );
}
