import { useState, type FormEvent } from 'react';
import { Button } from '../components/Button/Button';
import { useToast } from '../components/Toast/toast';
import authStyles from '../routes/Auth.module.css';
import styles from '../routes/Page.module.css';
import { clampGoal, GOAL_BOUNDS, GOAL_PRESETS } from './goal';
import { useDailyGoal } from './useDailyGoal';

/** The daily XP goal (Settings and Account). */
export function DailyGoalForm({ signedIn }: { signedIn: boolean }) {
  const [goal, save] = useDailyGoal();
  const toast = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = draft ?? String(goal);
  const valid = /^\d+$/.test(shown.trim()) && Number(shown) >= GOAL_BOUNDS.min && Number(shown) <= GOAL_BOUNDS.max;
  const changed = valid && clampGoal(shown) !== goal;

  const store = async (next: number) => {
    setBusy(true);
    try {
      await save(next);
      setDraft(null);
      toast({ title: `Daily goal set to ${next} XP`, tone: 'success' });
    } catch (err) {
      toast({ title: 'Could not save your daily goal', description: String(err), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (changed) void store(clampGoal(shown));
  };

  return (
    <form className={styles.settingRow} onSubmit={onSubmit} data-testid="daily-goal">
      <div className={styles.settingText}>
        <label htmlFor="daily-goal-input">
          <strong>Daily goal</strong>
        </label>
        <span className={styles.settingHint}>
          XP to earn each day: a review is 1 XP, a lesson 10–15, a solved problem up to 15. Days that reach the goal
          build your streak; changing it doesn't affect past days.{' '}
          {signedIn ? 'Saved to your account.' : 'Saved on this device.'}
        </span>
        <div role="group" aria-label="Common goals" style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          {GOAL_PRESETS.map((p) => (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={goal === p ? 'primary' : 'secondary'}
              aria-pressed={goal === p}
              disabled={busy}
              onClick={() => (goal === p ? undefined : void store(p))}
            >
              {p} XP
            </Button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          id="daily-goal-input"
          className={authStyles.input}
          style={{ width: 80, textAlign: 'right' }}
          type="number"
          inputMode="numeric"
          min={GOAL_BOUNDS.min}
          max={GOAL_BOUNDS.max}
          step={1}
          required
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" disabled={busy || !changed}>
          Save
        </Button>
      </div>
    </form>
  );
}
