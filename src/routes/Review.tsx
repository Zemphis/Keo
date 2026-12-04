import { useDataOwner } from '../db/owner';
import { ReviewSession } from '../review/ReviewSession';
import styles from './Page.module.css';

export default function Review() {
  const owner = useDataOwner();
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <h1 className={styles.title}>Review</h1>
      <ReviewSession key={owner} />
    </div>
  );
}
