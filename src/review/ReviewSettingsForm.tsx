import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/auth';
import { Button } from '../components/Button/Button';
import { useToast } from '../components/Toast/toast';
import { DEFAULT_REVIEW_SETTINGS, LIMIT_BOUNDS, parseReviewSettings, type ReviewSettings } from '../srs/settings';
import { useReviewSettings } from '../srs/useReviewSettings';
import authStyles from '../routes/Auth.module.css';
import styles from '../routes/Page.module.css';

type Draft = Record<keyof ReviewSettings, string>;

const FIELDS: { key: keyof ReviewSettings; label: string; hint: string }[] = [
  {
    key: 'newPerDay',
    label: 'New cards per day',
    hint: 'Cards from completed lessons introduced each day. 0 pauses new cards.',
  },
  {
    key: 'reviewsPerDay',
    label: 'Maximum reviews per day',
    hint: 'Most overdue first; the rest wait for tomorrow. Learning cards are never capped.',
  },
];

/** Daily limits for the review queue (Settings page). */
export function ReviewSettingsForm() {
  const { state } = useAuth();
  const [settings, save] = useReviewSettings();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const shown: Draft = draft ?? {
    newPerDay: String(settings.newPerDay),
    reviewsPerDay: String(settings.reviewsPerDay),
  };
  const parsed = parseReviewSettings(shown);
  const valid = FIELDS.every(({ key }) => /^\d+$/.test(shown[key].trim()));
  const changed = parsed.newPerDay !== settings.newPerDay || parsed.reviewsPerDay !== settings.reviewsPerDay;
  const isDefault =
    settings.newPerDay === DEFAULT_REVIEW_SETTINGS.newPerDay &&
    settings.reviewsPerDay === DEFAULT_REVIEW_SETTINGS.reviewsPerDay;

  const store = async (next: ReviewSettings) => {
    setBusy(true);
    try {
      await save(next);
      setDraft(null);
      toast({ title: 'Review limits saved', tone: 'success' });
    } catch (err) {
      toast({ title: 'Could not save your review limits', description: String(err), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (valid && changed) void store(parsed);
  };

  return (
    <form onSubmit={onSubmit} data-testid="review-settings">
      {FIELDS.map(({ key, label, hint }) => (
        <div key={key} className={styles.settingRow}>
          <div className={styles.settingText}>
            <label htmlFor={`review-${key}`}>
              <strong>{label}</strong>
            </label>
            <span className={styles.settingHint}>{hint}</span>
          </div>
          <input
            id={`review-${key}`}
            className={authStyles.input}
            style={{ width: 96, textAlign: 'right' }}
            type="number"
            inputMode="numeric"
            min={LIMIT_BOUNDS[key].min}
            max={LIMIT_BOUNDS[key].max}
            step={1}
            required
            value={shown[key]}
            onChange={(e) => setDraft({ ...shown, [key]: e.target.value })}
          />
        </div>
      ))}
      <div className={styles.settingRow}>
        <span className={styles.settingHint}>
          {state.status === 'signed_in' ? 'Saved to your account.' : 'Saved on this device.'}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          {!isDefault && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => void store(DEFAULT_REVIEW_SETTINGS)}>
              Reset to defaults
            </Button>
          )}
          <Button type="submit" variant="primary" disabled={busy || !valid || !changed}>
            Save limits
          </Button>
        </div>
      </div>
    </form>
  );
}
