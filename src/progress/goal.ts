import type { Owner } from '../db/types';

// The daily XP goal. An account's goal lives in profiles.daily_goal; a guest's in localStorage. Both are mirrored
// to localStorage per owner so code that records XP inside an IndexedDB transaction (addToDailyStats) can read the
// goal synchronously and mark the day as met.

/** Daily XP goal for guests and new profiles (matches profiles.daily_goal's default). */
export const DEFAULT_DAILY_GOAL = 20;
export const GOAL_BOUNDS = { min: 1, max: 1000 } as const;
/** Goals offered as one-click choices. */
export const GOAL_PRESETS = [10, 20, 30, 50] as const;

const key = (owner: Owner) => `keo.daily-goal:${owner}`;
const listeners = new Set<() => void>();

export function clampGoal(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(GOAL_BOUNDS.max, Math.max(GOAL_BOUNDS.min, Math.round(n))) : DEFAULT_DAILY_GOAL;
}

/** The goal last saved or seen for `owner` on this device. */
export function goalFor(owner: Owner): number {
  try {
    const raw = localStorage.getItem(key(owner));
    return raw === null ? DEFAULT_DAILY_GOAL : clampGoal(raw);
  } catch {
    return DEFAULT_DAILY_GOAL; // Storage blocked.
  }
}

/** Remembers `owner`'s goal on this device (the account's copy is in its profile). */
export function rememberGoal(owner: Owner, goal: number) {
  const value = String(clampGoal(goal));
  try {
    if (localStorage.getItem(key(owner)) === value) return;
    localStorage.setItem(key(owner), value);
  } catch {
    // Not saved; the default applies until the profile is seen again.
  }
  for (const l of listeners) l();
}

export function subscribeGoals(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('keo.daily-goal:')) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}
