import { Link } from 'react-router';
import { useAuth } from '../auth/auth';
import { Button } from '../components/Button/Button';
import { buttonClass } from '../components/Button/buttonClass';
import { Icon } from '../components/Icon/Icon';
import { SPONSOR_PLATFORM, SPONSOR_URL } from '../lib/sponsor';
import { DataSection } from '../account/DataSection';
import { InstallSettings } from '../app/InstallSettings';
import { isDesktop } from '../desktop/platform';
import { OfflineSettings } from '../app/OfflineSettings';
import { LanguageSetting } from '../content/LanguageSetting';
import { DailyGoalForm } from '../progress/DailyGoalForm';
import { ReviewSettingsForm } from '../review/ReviewSettingsForm';
import { usePlayful } from '../app/playful';
import { useTheme } from '../theme/theme';
import styles from './Page.module.css';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [playful, setPlayful] = usePlayful();
  const { state } = useAuth();
  const signedIn = state.status === 'signed_in';
  return (
    <div className={`${styles.page} ${styles.reading}`}>
      <h1 className={styles.title}>Settings</h1>
      <h2 className={styles.sectionTitle}>Appearance</h2>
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
          <strong>Playful copy</strong>
          <span className={styles.settingHint}>
            Now and then, a gentle cat pun in a success message. Never in errors. Saved on this device.
          </span>
        </div>
        <div role="group" aria-label="Playful copy" style={{ display: 'flex', gap: 8 }}>
          <Button
            variant={playful ? 'primary' : 'secondary'}
            aria-pressed={playful}
            onClick={() => setPlayful(true)}
            data-testid="playful-on"
          >
            On
          </Button>
          <Button
            variant={playful ? 'secondary' : 'primary'}
            aria-pressed={!playful}
            onClick={() => setPlayful(false)}
            data-testid="playful-off"
          >
            Off
          </Button>
        </div>
      </div>
      <h2 className={styles.sectionTitle}>Learning</h2>
      <LanguageSetting signedIn={signedIn} />
      <h2 className={styles.sectionTitle}>Daily goal</h2>
      <DailyGoalForm signedIn={signedIn} />
      <h2 className={styles.sectionTitle}>Reviews</h2>
      <ReviewSettingsForm />
      <h2 className={styles.sectionTitle}>Offline</h2>
      {!isDesktop && <InstallSettings />}
      <OfflineSettings />
      <h2 className={styles.sectionTitle}>Account</h2>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Account</strong>
          <span className={styles.settingHint}>
            {signedIn
              ? 'Your profile, time zone, progress export and import, sign-out and account deletion.'
              : 'You are a guest: progress is saved on this device only. Sign in to sync it across devices.'}
          </span>
        </div>
        <Link
          to={signedIn ? '/account' : '/signin?next=%2Fsettings'}
          className={buttonClass(signedIn ? 'secondary' : 'primary')}
        >
          {signedIn ? 'Manage account' : 'Sign in'}
        </Link>
      </div>
      {!signedIn && (
        <>
          <h2 className={styles.sectionTitle}>Your data</h2>
          <DataSection />
        </>
      )}
      <h2 className={styles.sectionTitle}>Support Keo</h2>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Keo is free and open source</strong>
          <span className={styles.settingHint}>
            If it helps you prepare, you can support its development on {SPONSOR_PLATFORM}. Entirely optional: every
            feature stays free.
          </span>
        </div>
        <a
          href={SPONSOR_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('secondary')}
          data-testid="settings-sponsor"
        >
          <Icon name="heart" />
          Support on {SPONSOR_PLATFORM}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
