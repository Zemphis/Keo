// Thin wrapper around ts-fsrs so the rest of the app never imports it directly.
// If we swap or tune the algorithm later, only this file changes.
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade, type ReviewLog } from 'ts-fsrs';

export { Rating, State } from 'ts-fsrs';
export type { Card, Grade, ReviewLog };

export const GRADES: readonly Grade[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];

export interface SchedulerOptions {
  /** Target probability of remembering a card when it comes due (0.7–0.97). */
  desiredRetention?: number;
  maximumIntervalDays?: number;
  /** Random spread on intervals so cards learned together don't all come due together. Off in tests. */
  fuzz?: boolean;
  /**
   * Minute-scale learning steps after a new card or a lapse (on by default). Problems turn them off: re-solving a
   * problem ten minutes later proves nothing, so their shortest interval is a day.
   */
  shortTerm?: boolean;
}

export function createScheduler(opts: SchedulerOptions = {}) {
  const maxDays = opts.maximumIntervalDays ?? 365 * 3;
  const engine = fsrs(
    generatorParameters({
      request_retention: opts.desiredRetention ?? 0.9,
      maximum_interval: maxDays,
      enable_fuzz: opts.fuzz ?? true,
      enable_short_term: opts.shortTerm ?? true,
    }),
  );

  // ts-fsrs keeps Easy at least a day or two longer than Good, even when that
  // goes past maximum_interval. We treat the maximum as a hard cap.
  const clamp = (card: Card, now: Date): Card => {
    const maxDue = now.getTime() + maxDays * 86_400_000;
    if (card.due.getTime() <= maxDue) return card;
    return { ...card, due: new Date(maxDue), scheduled_days: maxDays };
  };

  return {
    newCard(now: Date = new Date()): Card {
      return createEmptyCard(now);
    },

    /** Applies one review and returns the updated card plus the log entry to store. */
    review(card: Card, grade: Grade, now: Date = new Date()): { card: Card; log: ReviewLog } {
      const { card: next, log } = engine.next(card, now, grade);
      return { card: clamp(next, now), log };
    },

    /** Next due date for each possible grade, used to label the rating buttons ("10m", "4d"). */
    preview(card: Card, now: Date = new Date()): Record<Grade, Date> {
      const p = engine.repeat(card, now);
      const due = (g: Grade) => clamp(p[g].card, now).due;
      return {
        [Rating.Again]: due(Rating.Again),
        [Rating.Hard]: due(Rating.Hard),
        [Rating.Good]: due(Rating.Good),
        [Rating.Easy]: due(Rating.Easy),
      } as Record<Grade, Date>;
    },

    retrievability(card: Card, now: Date = new Date()): number {
      return engine.get_retrievability(card, now, false);
    },
  };
}

export type Scheduler = ReturnType<typeof createScheduler>;

/** A card that has never been reviewed, due now. */
export function newCard(now: Date = new Date()): Card {
  return createEmptyCard(now);
}

/** Short human label for the gap between now and a due date, e.g. "1m", "10m", "3d", "2mo". */
export function formatInterval(from: Date, to: Date): string {
  const minutes = Math.max(0, Math.round((to.getTime() - from.getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo`;
  return `${(days / 365).toFixed(1)}y`;
}
