import { Link } from 'react-router';
import { buttonClass } from '../components/Button/buttonClass';
import { Icon } from '../components/Icon/Icon';
import { ProgressRing } from '../components/ProgressRing/ProgressRing';
import { useTracks } from '../progress/hooks';
import type { Track } from '../data/types';
import { useStatus } from '../hooks/useStatus';
import styles from './Page.module.css';

function nextLesson(tracks: Track[]) {
  for (const t of tracks)
    for (const u of t.units)
      for (const l of u.lessons) if (l.status === 'in_progress' || l.status === 'available') return l;
  return null;
}

/** Placeholder "Today" panel; Phase 7 builds the real dashboard. */
export default function Home() {
  const { streak, dueToday, goal } = useStatus();
  const next = nextLesson(useTracks());
  return (
    <div className={`${styles.page} ${styles.wide}`}>
      <h1 className={styles.title}>Today</h1>
      <p className={styles.lead}>Your reviews, next lesson and daily goal at a glance.</p>
      <div className={styles.cards}>
        <div className={styles.card}>
          <span className={styles.cardLabel}>Due reviews</span>
          <span className={styles.cardValue}>{dueToday}</span>
          <Link to="/review" className={buttonClass('secondary', 'sm', styles.cardAction)}>
            <Icon name="cards" size={14} />
            Start review
          </Link>
        </div>
        <div className={styles.card}>
          <span className={styles.cardLabel}>Next lesson</span>
          <span className={styles.cardValue}>{next?.title ?? 'All done'}</span>
          {next && (
            <Link to={`/lesson/${next.id}`} className={buttonClass('primary', 'sm', styles.cardAction)}>
              Continue
            </Link>
          )}
        </div>
        <div className={styles.card}>
          <span className={styles.cardLabel}>Daily goal</span>
          <ProgressRing value={goal.done / goal.target} size={56} stroke={5} label="Daily goal">
            {Math.min(100, Math.round((goal.done / goal.target) * 100))}%
          </ProgressRing>
          <span className={styles.cardLabel}>
            {goal.done}/{goal.target} {goal.unit} · {streak}-day streak
          </span>
        </div>
      </div>
    </div>
  );
}
