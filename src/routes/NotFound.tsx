import { Link } from 'react-router';
import { Logo } from '../components/Logo/Logo';
import styles from './Page.module.css';

export default function NotFound() {
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <div className={styles.empty}>
        <Logo height={36} />
        <h1 className={styles.emptyTitle}>Page not found</h1>
        <Link to="/">Back to Today</Link>
      </div>
    </div>
  );
}
