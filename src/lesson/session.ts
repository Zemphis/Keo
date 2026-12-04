// The drill step's queue, Duolingo-style: drills come one at a time; a missed drill goes to the back of the queue
// and comes back until it is answered right once. Pure data so it can be saved and resumed.

export interface DrillSession {
  /** Number of drills in the lesson. */
  total: number;
  /** Drill indices still to answer; the first is the current one. A missed drill reappears at the end. */
  queue: number[];
  /** Drills answered wrong at least once, in the order they were first missed. */
  missed: number[];
}

/** XP for finishing a lesson, a bonus when every drill was right first try, and per lesson passed in a test-out. */
export const XP = { lesson: 10, perfectBonus: 5, testOut: 5 } as const;

export function startSession(total: number): DrillSession {
  return { total, queue: Array.from({ length: total }, (_, i) => i), missed: [] };
}

export const currentDrill = (s: DrillSession): number | undefined => s.queue[0];
export const isFinished = (s: DrillSession) => s.queue.length === 0;
export const isPerfect = (s: DrillSession) => s.missed.length === 0;

/** Drills answered right so far (each counts once, however many tries it took). */
export function solvedCount(s: DrillSession): number {
  return s.total - new Set(s.queue).size;
}

/** Records the answer to the current drill. */
export function answerCurrent(s: DrillSession, correct: boolean): DrillSession {
  const [current, ...rest] = s.queue;
  if (current === undefined) return s;
  if (correct) return { ...s, queue: rest };
  return {
    ...s,
    queue: [...rest, current],
    missed: s.missed.includes(current) ? s.missed : [...s.missed, current],
  };
}

/** XP for completing a lesson for the first time. */
export function lessonXp(perfect: boolean): number {
  return XP.lesson + (perfect ? XP.perfectBonus : 0);
}

// ---------------------------------------------------------------------------------------------------------------
// Saving the position in lesson_progress.step (at most 100 characters in the database):
//   'learn'                    reading the note
//   'drill:<n>:<queue>:<missed>'  n = drill count; queue and missed are drill indices, one base-36 digit each

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

export type SavedStep = { step: 'learn' } | { step: 'drill'; session: DrillSession | null };

export function encodeStep(saved: SavedStep): string {
  if (saved.step === 'learn') return 'learn';
  const s = saved.session;
  // Lessons with more drills than one digit can name just remember that drills started.
  if (!s || s.total > DIGITS.length) return 'drill';
  const enc = (xs: number[]) => xs.map((i) => DIGITS[i]).join('');
  return `drill:${s.total.toString(36)}:${enc(s.queue)}:${enc(s.missed)}`;
}

/** Reads a saved step for a lesson that now has `total` drills; a saved queue that no longer fits is dropped. */
export function decodeStep(step: string | null | undefined, total: number): SavedStep | null {
  if (!step) return null;
  if (step === 'learn') return { step: 'learn' };
  if (step === 'drill') return { step: 'drill', session: null };
  const m = /^drill:([0-9a-z]+):([0-9a-z]*):([0-9a-z]*)$/.exec(step);
  if (!m) return null;
  const n = parseInt(m[1], 36);
  const dec = (xs: string) => [...xs].map((c) => DIGITS.indexOf(c));
  const queue = dec(m[2]);
  const missed = dec(m[3]);
  const fits = n === total && [...queue, ...missed].every((i) => i >= 0 && i < total);
  // An empty queue means the drills were finished but completion was never recorded: start them again.
  if (!fits || queue.length === 0) return { step: 'drill', session: null };
  return { step: 'drill', session: { total, queue, missed: [...new Set(missed)] } };
}
