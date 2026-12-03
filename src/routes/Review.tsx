import { Icon } from '../components/Icon/Icon';
import { useStatus } from '../hooks/useStatus';
import styles from './Page.module.css';

/** Placeholder; the review queue arrives in Phase 5. */
export default function Review() {
  const { dueToday } = useStatus();
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <h1 className={styles.title}>Review</h1>
      <div className={styles.empty}>
        <Icon name="cards" size={32} />
        <strong>{dueToday} cards due today</strong>
        <span>Spaced-repetition reviews arrive in Phase 5.</span>
      </div>
    </div>
  );
}
