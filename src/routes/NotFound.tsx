import { Link } from 'react-router';
import { Logo } from '../components/Logo/Logo';
import styles from './Page.module.css';

export default function NotFound() {
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <div className={styles.empty}>
        <Logo height={36} />
        <strong>Page not found</strong>
        <Link to="/">Back to Today</Link>
      </div>
    </div>
  );
}
