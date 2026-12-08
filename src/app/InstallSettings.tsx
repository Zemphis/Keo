// Settings → Install (web build only): add Keo to the home screen or app list.
import { Button } from '../components/Button/Button';
import { buttonClass } from '../components/Button/buttonClass';
import styles from '../routes/Page.module.css';
import { promptInstall, useInstallState } from './install';

const RELEASES_URL = 'https://github.com/Zemphis/Keo/releases/latest';

/** A phone or tablet: no desktop app to suggest. */
const touchOnly = () => !matchMedia('(any-pointer: fine)').matches;

export function InstallSettings() {
  const state = useInstallState();
  const phone = touchOnly();

  const hint = {
    installed: 'Installed: open Keo from your home screen or app list. Your stored lessons and runtimes are kept.',
    prompt:
      'Add Keo to your home screen or app list. It opens in its own window, works offline and keeps what it has stored.',
    ios: 'In Safari, tap Share, then Add to Home Screen. Installed, Keo opens full screen and keeps what it has stored; in a browser tab, Safari clears a guest’s progress and the downloads after 7 days without a visit.',
    manual: phone
      ? 'Use Install app or Add to Home Screen in your browser’s menu, if it has one: Keo then opens like an app and keeps what it has stored.'
      : 'If your browser offers Install in its menu or address bar, use that to keep Keo in its own window. On a computer, the desktop app works best.',
  }[state];

  return (
    <div className={styles.settingRow} data-testid="install-app">
      <div className={styles.settingText}>
        <strong>Install Keo</strong>
        <span className={styles.settingHint}>{hint}</span>
      </div>
      {state === 'prompt' && (
        <Button variant="primary" onClick={() => void promptInstall()}>
          Install
        </Button>
      )}
      {state === 'manual' && !phone && (
        <a className={buttonClass('secondary')} href={RELEASES_URL} target="_blank" rel="noreferrer">
          Desktop app
        </a>
      )}
    </div>
  );
}
