import { useState } from 'react';
import { Button } from '../components/Button/Button';
import { useToast } from '../components/Toast/toast';
import { LANGUAGE_LABEL, LANGUAGES } from './language';
import { useLanguage } from './useLanguage';
import styles from '../routes/Page.module.css';

/** The programming language setting: which version of the lessons to show and what problems open in. */
export function LanguageSetting({ signedIn }: { signedIn: boolean }) {
  const [language, setLanguage] = useLanguage();
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const choose = async (next: typeof language) => {
    if (next === language || saving) return;
    setSaving(true);
    try {
      await setLanguage(next);
    } catch (e) {
      toast({ title: "Couldn't save the language", description: (e as Error).message, tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className={styles.settingRow}>
      <div className={styles.settingText}>
        <strong>Programming language</strong>
        <span className={styles.settingHint}>
          Lessons, drills, cards and problems are shown in this language where they've been written for it; the rest
          stay in C++. Your review schedule is shared between languages.{' '}
          {signedIn ? 'Saved to your account.' : 'Saved on this device.'}
        </span>
      </div>
      <div role="group" aria-label="Programming language" style={{ display: 'flex', gap: 8 }}>
        {LANGUAGES.map((l) => (
          <Button
            key={l}
            variant={language === l ? 'primary' : 'secondary'}
            aria-pressed={language === l}
            disabled={saving}
            onClick={() => void choose(l)}
            data-testid={`language-${l}`}
          >
            {LANGUAGE_LABEL[l]}
          </Button>
        ))}
      </div>
    </div>
  );
}
