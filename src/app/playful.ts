// Playful copy (ROADMAP step 39): now and then a success toast gets a gentle cat pun. Never in errors, never while
// the learner is answering (toasts don't appear then), and off with one switch in Settings. Saved on this device.
import { useSyncExternalStore } from 'react';

export const PLAYFUL_KEY = 'keo.playful';

/** One success toast in this many, on average, gets a pun. */
export const PUN_CHANCE = 1 / 4;

export const PUNS = [
  'Purr-fect.',
  'Paws-itively done.',
  'Claw-some.',
  'Meow that’s progress.',
  'The cat approves.',
  'Smooth as a whisker.',
];

const listeners = new Set<() => void>();

export function playfulEnabled(): boolean {
  try {
    return localStorage.getItem(PLAYFUL_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setPlayful(on: boolean) {
  try {
    localStorage.setItem(PLAYFUL_KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  listeners.forEach((l) => l());
}

export function usePlayful(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    playfulEnabled,
    () => true,
  );
  return [on, setPlayful];
}

/**
 * The pun for a success toast, or null. `roll` is a random number in [0, 1): below PUN_CHANCE gets a pun, and the
 * rest of the range picks which one.
 */
export function punFor(roll: number, enabled = playfulEnabled()): string | null {
  if (!enabled || roll >= PUN_CHANCE) return null;
  return PUNS[Math.floor((roll / PUN_CHANCE) * PUNS.length)];
}
