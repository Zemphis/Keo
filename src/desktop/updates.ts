// Updates for the desktop app: the updater plugin reads latest.json from the newest published GitHub Release, checks
// its signature against the public key in tauri.conf.json, and runs the new installer. Progress lives in WebView2's
// storage under the user's AppData, which the installer doesn't touch, so it survives updates.
import { relaunch } from '@tauri-apps/plugin-process';
import { check, type Update } from '@tauri-apps/plugin-updater';

/** First check a little after startup (not while the app is still loading), then every 6 hours. */
export const FIRST_CHECK_MS = 15_000;
export const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

export type UpdateCheck = { type: 'available'; update: Update } | { type: 'none' } | { type: 'error'; message: string };

export async function checkForUpdate(): Promise<UpdateCheck> {
  try {
    const update = await check();
    return update ? { type: 'available', update } : { type: 'none' };
  } catch (e) {
    return { type: 'error', message: e instanceof Error ? e.message : String(e) };
  }
}

/** Downloads and installs; on Windows the installer closes Keo and the app restarts on the new version. */
export async function installUpdate(update: Update, onProgress: (fraction: number | null) => void): Promise<void> {
  let total = 0;
  let received = 0;
  await update.downloadAndInstall((event) => {
    if (event.event === 'Started') total = event.data.contentLength ?? 0;
    else if (event.event === 'Progress') {
      received += event.data.chunkLength;
      onProgress(total ? Math.min(received / total, 1) : null);
    }
  });
  await relaunch();
}
