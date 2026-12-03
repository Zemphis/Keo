import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { signOut } from '../auth/authApi';
import { browserTimeZone, displayName, useAuth } from '../auth/auth';
import { Button } from '../components/Button/Button';
import { useToast } from '../components/Toast/toast';
import authStyles from './Auth.module.css';
import styles from './Page.module.css';

/** Account basics. Phase 7 adds daily goal, export/import and account deletion. */
export default function Account() {
  const { state, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (state.status !== 'signed_in') return null; // RequireAccount handles guests
  const { user, profile } = state;
  const shownName = name ?? profile?.display_name ?? displayName(user, profile);
  const tz = browserTimeZone();

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile({ display_name: shownName.trim() || null });
      setName(null);
      toast({ title: 'Name saved', tone: 'success' });
    } catch (err) {
      toast({ title: 'Could not save your name', description: String(err), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const applyBrowserZone = async () => {
    if (!tz) return;
    try {
      await updateProfile({ timezone: tz });
      toast({ title: `Time zone set to ${tz}`, tone: 'success' });
    } catch (err) {
      toast({ title: 'Could not update your time zone', description: String(err), tone: 'danger' });
    }
  };

  const doSignOut = async () => {
    try {
      await signOut();
      navigate('/', { replace: true });
      toast({ title: 'Signed out', description: 'You are browsing as a guest.' });
    } catch (err) {
      toast({ title: 'Could not sign out', description: String(err), tone: 'danger' });
    }
  };

  return (
    <div className={`${styles.page} ${styles.reading}`} data-testid="account">
      <h1 className={styles.title}>Account</h1>

      <form className={styles.settingRow} onSubmit={saveName}>
        <div className={styles.settingText}>
          <label htmlFor="display-name">
            <strong>Display name</strong>
          </label>
          <span className={styles.settingHint}>Shown in the app. Up to 80 characters.</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            id="display-name"
            className={authStyles.input}
            maxLength={80}
            value={shownName}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" disabled={busy || name === null}>
            Save
          </Button>
        </div>
      </form>

      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Email</strong>
          <span className={styles.settingHint}>{user.email ?? 'None'}</span>
        </div>
      </div>

      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Time zone</strong>
          <span className={styles.settingHint}>
            {profile?.timezone ?? 'Not set'}. Streaks and daily goals roll over at midnight here.
          </span>
        </div>
        {tz && profile && profile.timezone !== tz && (
          <Button size="sm" onClick={applyBrowserZone}>
            Use {tz}
          </Button>
        )}
      </div>

      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Sign out</strong>
          <span className={styles.settingHint}>Signs out on this device only.</span>
        </div>
        <Button variant="danger" onClick={doSignOut} data-testid="signout">
          Sign out
        </Button>
      </div>
    </div>
  );
}
