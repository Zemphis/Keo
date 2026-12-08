// The page's side of the desktop shell: menu items that act inside the app, and sign-in links coming back from the
// system browser. Loaded only in the desktop app.
import { listen } from '@tauri-apps/api/event';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { setShortcutsOpen } from '../app/shortcuts';
import { takeNext } from '../auth/authApi';
import { listenForSignIn } from './signIn';

/** Sent by src-tauri/src/lib.rs with the menu item's id. */
const MENU_EVENT = 'keo://menu';

export default function DesktopBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    const stop = listen<string>(MENU_EVENT, ({ payload }) => {
      if (payload === 'settings') void navigate('/settings');
      else if (payload === 'shortcuts') setShortcutsOpen(true);
    });
    return () => void stop.then((f) => f());
  }, [navigate]);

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
