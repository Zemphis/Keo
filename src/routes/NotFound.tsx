import { Link } from 'react-router';
import { Icon } from '../components/Icon/Icon';
import styles from './Page.module.css';

export default function NotFound() {
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <div className={styles.empty}>
        <Icon name="file" size={32} />
        <strong>Page not found</strong>
        <Link to="/">Back to Today</Link>
      </div>
    </div>
  );
}
