import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { signOut } from '../auth/authApi';
import { Button } from '../components/Button/Button';
import { Icon } from '../components/Icon/Icon';
import { Modal } from '../components/Modal/Modal';
import { useToast } from '../components/Toast/toast';
import { deleteOwnerData, localDb } from '../db/localDb';
import { loadedSupabase } from '../lib/supabase';
import authStyles from '../routes/Auth.module.css';
import styles from '../routes/Page.module.css';

const CONFIRM_WORD = 'delete';

/** Deletes the account and all its progress, after typing a confirmation word. */
export function DeleteAccount({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const confirmed = typed.trim().toLowerCase() === CONFIRM_WORD;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = loadedSupabase();
    if (!confirmed || !supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw new Error(error.message);
      await deleteOwnerData(localDb(), userId);
      try {
        localStorage.removeItem(`keo.daily-goal:${userId}`);
      } catch {
        // Storage blocked: nothing was saved there either.
      }
      // The session belongs to a user that no longer exists; drop it on this device.
      await signOut().catch(() => undefined);
      navigate('/', { replace: true });
      toast({ title: 'Account deleted', description: 'Your account and all its progress have been removed.' });
    } catch (err) {
      setBusy(false);
      toast({ title: 'Could not delete your account', description: String(err), tone: 'danger' });
    }
  };

  return (
    <div className={styles.settingRow}>
      <div className={styles.settingText}>
        <strong>Delete account</strong>
        <span className={styles.settingHint}>
          Permanently removes your account and all its progress from Keo's servers and this device.
        </span>
      </div>
      <Modal
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setTyped('');
        }}
        title="Delete your account?"
        description="This removes your account, profile, lessons, cards, review history, solutions and stats. It can't be undone. Export your progress first if you might want it later."
        trigger={
          <Button variant="danger" data-testid="delete-account">
            <Icon name="trash" size={14} />
            Delete account
          </Button>
        }
      >
        <form onSubmit={(e) => void onSubmit(e)} style={{ display: 'grid', gap: 12 }}>
          <label htmlFor="confirm-delete">
            Type <strong>{CONFIRM_WORD}</strong> to confirm.
          </label>
          <input
            id="confirm-delete"
            className={authStyles.input}
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            data-testid="confirm-delete"
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={!confirmed || busy} data-testid="confirm-delete-button">
              {busy ? 'Deleting…' : 'Delete everything'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
