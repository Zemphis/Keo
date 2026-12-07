import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '../components/Button/Button';
import { Icon } from '../components/Icon/Icon';
import { useToast } from '../components/Toast/toast';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { GUEST } from '../db/types';
import styles from '../routes/Page.module.css';
import { useSync } from '../sync/sync';

/** Largest backup file accepted (a year of heavy use is a few MB). */
const MAX_IMPORT_BYTES = 50 * 1024 * 1024;

/** The backup code (and the zod schemas that check imports), loaded only when exporting or importing. */
const loadBackup = () => import('../sync/backup');

/** Export progress as JSON and import a backup (Account page, and Settings for guests). */
export function DataSection() {
  const owner = useDataOwner();
  const { syncNow } = useSync();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const guest = owner === GUEST;

  const exportNow = async () => {
    setBusy('export');
    try {
      // Bring in other devices' latest first, so the file is complete (offline, this device's copy is used).
      if (!guest) await syncNow();
      const { buildBackup, backupFileName } = await loadBackup();
      const backup = await buildBackup(localDb(), owner, __APP_VERSION__);
      const blob = new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      toast({ title: 'Could not export your progress', description: String(e), tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ''; // choosing the same file again still fires
    if (!f) return;
    setBusy('import');
    try {
      const { BackupError, describeImport, importBackup, parseBackup } = await loadBackup();
      if (f.size > MAX_IMPORT_BYTES) throw new BackupError('This file is too large to be a Keo backup.');
      const backup = parseBackup(await f.text());
      const summary = await importBackup(localDb(), owner, backup);
      toast({
        title: 'Backup imported',
        description: `Merged ${describeImport(summary)}${guest ? '.' : '; syncing to your account.'}`,
        tone: 'success',
      });
    } catch (err) {
      toast({
        title: 'Could not import that file',
        description: err instanceof Error && err.name === 'BackupError' ? err.message : String(err),
        tone: 'danger',
        duration: 8000,
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Export progress</strong>
          <span className={styles.settingHint}>
            Download everything you've done (lessons, cards, reviews, solutions and daily stats) as a JSON file.
          </span>
        </div>
        <Button onClick={() => void exportNow()} disabled={busy !== null} data-testid="export-progress">
          <Icon name="download" size={14} />
          {busy === 'export' ? 'Exporting…' : 'Export'}
        </Button>
      </div>
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Import a backup</strong>
          <span className={styles.settingHint}>
            Merges a keo-progress file into {guest ? 'this device' : 'your account'}: newer changes win and nothing is
            counted twice, so importing the same file again is safe.
          </span>
        </div>
        <Button onClick={() => file.current?.click()} disabled={busy !== null} data-testid="import-progress">
          <Icon name="upload" size={14} />
          {busy === 'import' ? 'Importing…' : 'Import'}
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => void onFile(e)}
          data-testid="import-file"
        />
      </div>
    </>
  );
}
