import { useAuth } from '../../auth/auth';
import { useStatus, type SyncState } from '../../hooks/useStatus';
import { useSync } from '../../sync/sync';
import { useTheme } from '../../theme/theme';
import { IconButton } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { ProgressRing } from '../ProgressRing/ProgressRing';
import { Tooltip } from '../Tooltip/Tooltip';
import styles from './StatusBar.module.css';
import { setShortcutsOpen } from '../../app/shortcuts';

const SYNC_LABEL: Record<SyncState, string> = {
  synced: 'All changes synced',
  pending: 'Changes waiting to sync',
  syncing: 'Syncing…',
  offline: 'Offline: changes are saved on this device and sync when you reconnect',
  error: "Couldn't sync: changes are saved on this device and will be retried",
};

const SYNC_TEXT: Record<SyncState, string> = {
  synced: 'Synced',
  pending: 'Saving',
  syncing: 'Syncing',
  offline: 'Offline',
  error: 'Sync failed',
};

const timeOf = (d: Date) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export function StatusBar() {
  const { streak, freezes, todayMet, dueToday, goal, sync } = useStatus();
  const streakTip =
    `${streak}-day streak` +
    (todayMet ? ', goal met today' : streak > 0 ? ": meet today's goal to extend it" : '') +
    (freezes ? ` · ${freezes} streak ${freezes === 1 ? 'freeze' : 'freezes'} saved` : '');
  const { theme, toggleTheme } = useTheme();
  const { state } = useAuth();
  const { pending, lastSyncedAt, syncNow } = useSync();
  const guest = state.status === 'guest';
  const syncTip =
    SYNC_LABEL[sync] +
    (pending ? ` (${pending} ${pending === 1 ? 'change' : 'changes'})` : '') +
    (lastSyncedAt ? `. Last synced ${timeOf(lastSyncedAt)}.` : '.') +
    (sync === 'syncing' ? '' : ' Click to sync now.');

  return (
    <footer className={styles.bar} aria-label="Status">
      <Tooltip content={streakTip}>
        <span
          className={`${styles.item} ${styles.streak}`}
          tabIndex={0}
          data-testid="status-streak"
          data-met={todayMet}
        >
          <Icon name="flame" size={14} />
          {streak}
        </span>
      </Tooltip>
      <Tooltip content="Review cards due today">
        <span className={`${styles.item} ${styles.due}`} tabIndex={0} data-testid="status-due">
          <Icon name="cards" size={14} />
          {dueToday} due
        </span>
      </Tooltip>
      <Tooltip content={`Daily goal: ${goal.done}/${goal.target} ${goal.unit}`}>
        <span className={styles.item} tabIndex={0} data-testid="status-goal">
          <ProgressRing value={goal.done / goal.target} size={14} stroke={2.5} label="Daily goal" />
          {goal.done}/{goal.target} {goal.unit}
        </span>
      </Tooltip>
      <span className={styles.spacer} />
      {guest ? (
        <Tooltip content="Guest: progress is saved on this device only. Sign in to keep it.">
          <span className={styles.item} tabIndex={0} data-sync="guest" data-testid="status-sync">
            <Icon name="user" size={14} />
            <span className={styles.syncText}>Guest</span>
          </span>
        </Tooltip>
      ) : (
        <Tooltip content={syncTip}>
          <button
            type="button"
            className={`${styles.item} ${styles.syncButton}`}
            data-sync={sync}
            data-testid="status-sync"
            aria-label={syncTip}
            disabled={sync === 'syncing'}
            onClick={() => void syncNow()}
          >
            <span className={styles.syncDot} aria-hidden="true" />
            <span className={styles.syncText}>{SYNC_TEXT[sync]}</span>
          </button>
        </Tooltip>
      )}
      <IconButton
        label="Keyboard shortcuts (?)"
        onClick={() => setShortcutsOpen(true)}
        className={styles.themeButton}
        data-testid="shortcuts-button"
      >
        <Icon name="keyboard" size={14} />
      </IconButton>
      <IconButton
        label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        onClick={toggleTheme}
        className={styles.themeButton}
        data-testid="theme-toggle"
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
      </IconButton>
    </footer>
  );
}
