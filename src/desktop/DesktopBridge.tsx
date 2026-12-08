// The page's side of the desktop shell: menu items that act inside the app. Loaded only in the desktop app.
import { listen } from '@tauri-apps/api/event';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { setShortcutsOpen } from '../app/shortcuts';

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
  return null;
}
