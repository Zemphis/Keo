import { NavLink, useParams } from 'react-router';
import { useTracks } from '../../progress/hooks';
import { ContentBoundary } from '../../content/ContentBoundary';
import { useStatus } from '../../hooks/useStatus';
import { SPONSOR_URL } from '../../lib/sponsor';
import { Icon, type IconName } from '../Icon/Icon';
import { CurriculumTree } from './CurriculumTree';
import styles from './Sidebar.module.css';

function NavItem({ to, icon, label, badge }: { to: string; icon: IconName; label: string; badge?: number }) {
  return (
    <NavLink to={to} end className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
      <Icon name={icon} />
      <span className={styles.navLabel}>{label}</span>
      {!!badge && <span className={styles.badge}>{badge}</span>}
    </NavLink>
  );
}

function Curriculum({ activeLessonId }: { activeLessonId?: string }) {
  return <CurriculumTree tracks={useTracks()} activeLessonId={activeLessonId} />;
}

export function Sidebar() {
  const { lessonId } = useParams();
  const { dueToday } = useStatus();
  return (
    <div className={styles.sidebar}>
      <nav aria-label="Main" className={styles.nav}>
        <NavItem to="/" icon="home" label="Home" />
        <NavItem to="/review" icon="cards" label="Review" badge={dueToday} />
        <NavItem to="/cards" icon="list" label="Cards" />
        <NavItem to="/stats" icon="chart" label="Stats" />
        <NavItem to="/settings" icon="settings" label="Settings" />
      </nav>
      <div className={styles.sectionTitle}>Curriculum</div>
      <div className={styles.tree}>
        <ContentBoundary compact fallback={null}>
          <Curriculum activeLessonId={lessonId} />
        </ContentBoundary>
      </div>
      {import.meta.env.DEV && (
        <nav aria-label="Developer" className={styles.devNav}>
          <NavItem to="/dev" icon="flask" label="Phase 0 checks" />
          <NavItem to="/dev/ui" icon="code" label="UI gallery" />
          <NavItem to="/dev/review" icon="file" label="Content review" />
        </nav>
      )}
      <div className={styles.footerNav}>
        <a
          href={SPONSOR_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.navItem} ${styles.sponsor}`}
          data-testid="sidebar-sponsor"
        >
          <Icon name="heart" />
          <span className={styles.navLabel}>Support Keo</span>
          <Icon name="externalLink" size={12} />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
