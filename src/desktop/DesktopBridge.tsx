// The page's side of the desktop shell: menu items that act inside the app, sign-in links coming back from the
// system browser, and update checks. Loaded only in the desktop app.
import { listen } from '@tauri-apps/api/event';
import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { setShortcutsOpen } from '../app/shortcuts';
import { takeNext } from '../auth/authApi';
import { useToast } from '../components/Toast/toast';
import { listenForSignIn } from './signIn';
import { CHECK_EVERY_MS, checkForUpdate, FIRST_CHECK_MS, installUpdate } from './updates';

/** Sent by src-tauri/src/lib.rs with the menu item's id. */
const MENU_EVENT = 'keo://menu';

export default function DesktopBridge() {
  const navigate = useNavigate();
  const toast = useToast();

  /** Offers a newer version. `manual`: the learner asked (Help → Check for updates), so also say when there's none. */
  const checkUpdates = useCallback(
    async (manual: boolean) => {
      const result = await checkForUpdate();
      if (result.type === 'available') {
        const { update } = result;
        toast({
          title: `Keo ${update.version} is available`,
          description: 'Install it now; Keo restarts and your progress is kept.',
          action: {
            label: 'Install and restart',
            onClick: () => {
              toast({ title: `Downloading Keo ${update.version}…`, duration: 120_000 });
              installUpdate(update, () => {}).catch((e: unknown) =>
                toast({
                  title: "Couldn't install the update",
                  description: e instanceof Error ? e.message : String(e),
                  tone: 'danger',
                }),
              );
            },
          },
          // Stays until dismissed: a missed offer would otherwise wait for the next check, hours later.
          duration: Infinity,
        });
      } else if (manual) {
        toast(
          result.type === 'none'
            ? { title: "You're on the latest version of Keo", tone: 'success' }
            : { title: "Couldn't check for updates", description: result.message, tone: 'warning' },
        );
      }
    },
    [toast],
  );

  useEffect(() => {
    const first = setTimeout(() => void checkUpdates(false), FIRST_CHECK_MS);
    const every = setInterval(() => void checkUpdates(false), CHECK_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [checkUpdates]);

  useEffect(() => {
    const stop = listen<string>(MENU_EVENT, ({ payload }) => {
      if (payload === 'settings') void navigate('/settings');
      else if (payload === 'shortcuts') setShortcutsOpen(true);
      else if (payload === 'updates') void checkUpdates(true);
    });
    return () => void stop.then((f) => f());
  }, [navigate, checkUpdates]);

  // Sign-in coming back from the system browser: signed in, go where the learner was headed; otherwise show why on
  // the callback page.
  useEffect(
    () =>
      listenForSignIn((result) => {
        if (result.ok) void navigate(takeNext(), { replace: true });
        else void navigate(`/auth/callback?error_description=${encodeURIComponent(result.message)}`);
      }),
    [navigate],
  );
  return null;
}
