import { NavLink, useParams } from 'react-router';
import { MOCK_CURRICULUM } from '../../data/curriculum.mock';
import { useStatus } from '../../hooks/useStatus';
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

export function Sidebar() {
  const { lessonId } = useParams();
  const { dueToday } = useStatus();
  return (
    <div className={styles.sidebar}>
      <nav aria-label="Main" className={styles.nav}>
        <NavItem to="/" icon="home" label="Home" />
        <NavItem to="/review" icon="cards" label="Review" badge={dueToday} />
        <NavItem to="/settings" icon="settings" label="Settings" />
      </nav>
      <div className={styles.sectionTitle}>Curriculum</div>
      <div className={styles.tree}>
        <CurriculumTree tracks={MOCK_CURRICULUM} activeLessonId={lessonId} />
      </div>
      {import.meta.env.DEV && (
        <nav aria-label="Developer" className={styles.devNav}>
          <NavItem to="/dev" icon="flask" label="Phase 0 checks" />
          <NavItem to="/dev/ui" icon="code" label="UI gallery" />
        </nav>
      )}
    </div>
  );
}
