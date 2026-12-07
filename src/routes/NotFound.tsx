import { Link } from 'react-router';
import { KnockedOverCat } from '../components/Cat/Cat';
import styles from './Page.module.css';

export default function NotFound() {
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <div className={styles.empty}>
        <KnockedOverCat />
        <h1 className={styles.emptyTitle}>Page not found</h1>
        <p className={styles.emptyText}>Whatever was here seems to have been knocked off the table.</p>
        <Link to="/">Back to Today</Link>
      </div>
    </div>
  );
}
