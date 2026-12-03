import { useEffect } from 'react';
import { useAuth } from '../auth/auth';
import { useToast } from '../components/Toast/toast';
import { supabase } from '../lib/supabase';
import { describeSummary, hasGuestData, supabaseRemote, uploadGuestProgress } from './guestUpload';
import { localDb } from './localDb';

// One attempt per user per page load, even under StrictMode's double effects.
const attempted = new Set<string>();

/**
 * When someone signs in on a device that has guest progress, moves it into their account.
 * Renders nothing. Failures leave the guest rows in place and are retried on the next page load.
 */
export function GuestProgressUpload() {
  const { state } = useAuth();
  const toast = useToast();
  const userId = state.status === 'signed_in' ? state.user.id : null;

  useEffect(() => {
    if (!userId || !supabase || attempted.has(userId)) return;
    attempted.add(userId);
    const client = supabase;
    void (async () => {
      const db = localDb();
      try {
        if (!(await hasGuestData(db))) return;
        const summary = await uploadGuestProgress(db, supabaseRemote(client, userId), userId);
        toast({
          title: 'Guest progress saved to your account',
          description: `Moved ${describeSummary(summary)} from this device.`,
          tone: 'success',
        });
      } catch (e) {
        console.error('Guest progress upload failed', e);
        toast({
          title: "Couldn't save your guest progress yet",
          description: "It's still on this device and will be uploaded next time you open Keo.",
          tone: 'warning',
          duration: 8000,
        });
      }
    })();
  }, [userId, toast]);

  return null;
}
