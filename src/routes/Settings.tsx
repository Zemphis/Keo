import { Button } from '../components/Button/Button';
import { useTheme } from '../theme/theme';
import styles from './Page.module.css';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <h1 className={styles.title}>Settings</h1>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Theme</strong>
          <span className={styles.settingHint}>Dark is the default. Saved on this device.</span>
        </div>
        <div role="group" aria-label="Theme" style={{ display: 'flex', gap: 8 }}>
          <Button
            variant={theme === 'dark' ? 'primary' : 'secondary'}
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme('dark')}
          >
            Dark
          </Button>
          <Button
            variant={theme === 'light' ? 'primary' : 'secondary'}
            aria-pressed={theme === 'light'}
            onClick={() => setTheme('light')}
          >
            Light
          </Button>
        </div>
      </div>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Daily goal, account, export</strong>
          <span className={styles.settingHint}>Arrive with accounts (Phase 2) and sync (Phase 7).</span>
        </div>
      </div>
    </div>
  );
}
