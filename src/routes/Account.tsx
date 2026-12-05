import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { signOut } from '../auth/authApi';
import { browserTimeZone, displayName, useAuth } from '../auth/auth';
import { Button } from '../components/Button/Button';
import { Modal } from '../components/Modal/Modal';
import { useToast } from '../components/Toast/toast';
import { DataSection } from '../account/DataSection';
import { DeleteAccount } from '../account/DeleteAccount';
import { localDb } from '../db/localDb';
import { DailyGoalForm } from '../progress/DailyGoalForm';
import { pendingCount } from '../sync/outbox';
import { useSync } from '../sync/sync';
import authStyles from './Auth.module.css';
import styles from './Page.module.css';

/** Profile, daily goal, progress export/import, sign-out and account deletion. */
export default function Account() {
  const { state, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [unsent, setUnsent] = useState(0);
  const { syncNow } = useSync();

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

  const finishSignOut = async () => {
    setUnsent(0);
    try {
      await signOut();
      navigate('/', { replace: true });
      toast({ title: 'Signed out', description: 'You are browsing as a guest.' });
    } catch (err) {
      toast({ title: 'Could not sign out', description: String(err), tone: 'danger' });
    }
  };

  // Try to send any unsent changes first; if that fails, say so before signing out. Either way they stay on this
  // device and are sent the next time this account signs in here.
  const doSignOut = async () => {
    if ((await pendingCount(localDb(), user.id)) > 0) {
      await syncNow();
      const left = await pendingCount(localDb(), user.id);
      if (left > 0) return setUnsent(left);
    }
    await finishSignOut();
  };

  return (
    <div className={`${styles.page} ${styles.reading}`} data-testid="account">
      <h1 className={styles.title}>Account</h1>
      <h2 className={styles.sectionTitle}>Profile</h2>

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

      <h2 className={styles.sectionTitle}>Daily goal</h2>
      <DailyGoalForm signedIn />

      <h2 className={styles.sectionTitle}>Your data</h2>
      <DataSection />

      <h2 className={styles.sectionTitle}>Session</h2>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Sign out</strong>
          <span className={styles.settingHint}>Signs out on this device only.</span>
        </div>
        <Button onClick={() => void doSignOut()} data-testid="signout">
          Sign out
        </Button>
      </div>
      <Modal
        open={unsent > 0}
        onOpenChange={(o) => !o && setUnsent(0)}
        title="Some changes haven't synced"
        description={`${unsent} ${unsent === 1 ? 'change' : 'changes'} from this device couldn't be sent to your account yet (are you offline?). They stay on this device and are sent the next time you sign in here.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setUnsent(0)}>
              Stay signed in
            </Button>
            <Button variant="danger" onClick={() => void finishSignOut()} data-testid="signout-anyway">
              Sign out anyway
            </Button>
          </>
        }
      />

      <h2 className={styles.sectionTitle}>Danger zone</h2>
      <DeleteAccount userId={user.id} />
    </div>
  );
}
