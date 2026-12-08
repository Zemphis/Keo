// Settings → Offline: what's stored on this device, and downloading the code runtimes ahead of time.
import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/Button/Button';
import { useToast } from '../components/Toast/toast';
import { LANGUAGE_LABEL, LANGUAGES, type Language } from '../content/language';
import { formatMb, RUNTIME_NAME } from '../problem/toolchain';
import styles from '../routes/Page.module.css';
import { isDesktop } from '../desktop/platform';
import { downloadRuntime, offlineStatus, offlineSupported, type OfflineStatus } from './offline';

export function OfflineSettings() {
  const [status, setStatus] = useState<OfflineStatus | null | 'loading'>('loading');
  const [busy, setBusy] = useState<{ language: Language; received: number } | null>(null);
  const toast = useToast();

  const refresh = useCallback(() => {
    offlineStatus().then(setStatus, () => setStatus(null));
  }, []);
  useEffect(() => {
    if (!offlineSupported) return;
    refresh();
    // On a first visit the worker takes over a moment after the page loads.
    navigator.serviceWorker.addEventListener('controllerchange', refresh);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', refresh);
  }, [refresh]);

  if (isDesktop) {
    return (
      <div className={styles.settingRow} data-testid="offline-app">
        <div className={styles.settingText}>
          <strong>Offline use</strong>
          <span className={styles.settingHint}>
            Included in the app: every lesson, and the C++ and Python runtimes, work without a connection. Progress
            syncs when you reconnect.
          </span>
        </div>
      </div>
    );
  }
  if (!offlineSupported) {
    return (
      <div className={styles.settingRow}>
        <div className={styles.settingText}>
          <strong>Offline use</strong>
          <span className={styles.settingHint}>
            Set up by the installed app and production builds; not available in this development build.
          </span>
        </div>
      </div>
    );
  }
  if (status === 'loading') return null;

  const download = async (language: Language) => {
    if (!status) return;
    setBusy({ language, received: 0 });
    try {
      await downloadRuntime(status.runtimes[language].files, (received) => setBusy({ language, received }));
      toast({ title: `The ${RUNTIME_NAME[language]} is stored for offline use`, tone: 'success' });
    } catch (e) {
      toast({
        title: `Couldn't download the ${RUNTIME_NAME[language]}`,
        description: navigator.onLine ? (e as Error).message : 'You are offline. Try again once you are connected.',
        tone: 'danger',
      });
    } finally {
      setBusy(null);
      refresh();
    }
  };

  return (
    <>
      <div className={styles.settingRow} data-testid="offline-app">
        <div className={styles.settingText}>
          <strong>App and lessons</strong>
          <span className={styles.settingHint}>
            {status?.appStored
              ? 'Stored on this device: Keo starts and every lesson opens without a connection. Progress syncs when you reconnect.'
              : 'Being stored on this device. Once it is, Keo works without a connection.'}
          </span>
        </div>
      </div>
      {LANGUAGES.map((language) => {
        const r = status?.runtimes[language];
        const stored = !!r && r.bytes > 0 && r.storedBytes >= r.bytes;
        const mine = busy?.language === language;
        return (
          <div key={language} className={styles.settingRow} data-testid={`offline-${language}`}>
            <div className={styles.settingText}>
              <strong>{LANGUAGE_LABEL[language]} runtime</strong>
              <span className={styles.settingHint}>
                {!r
                  ? 'Stored the first time you run code.'
                  : stored
                    ? `Stored on this device (${formatMb(r.bytes)}): code runs offline.`
                    : `Downloaded the first time you run ${LANGUAGE_LABEL[language]} code. Download it now to run code offline from the start (${formatMb(r.bytes)} of storage).`}
              </span>
            </div>
            {r && !stored && (
              <Button disabled={!!busy} onClick={() => void download(language)} data-testid={`download-${language}`}>
                {mine ? `${formatMb(busy.received)} of ${formatMb(r.bytes)}` : 'Download'}
              </Button>
            )}
          </div>
        );
      })}
    </>
  );
}
