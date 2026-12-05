// Recording one review: the card's new FSRS state, an append-only review_log row and today's counters, in one
// IndexedDB transaction under the current owner (the Phase 7 sync engine uploads them).
import type { KeoDb } from '../db/localDb';
import type { CardStateRow, Owner, ReviewLogRow } from '../db/types';
import { addToDailyStats } from '../progress/dailyStats';
import { localDay } from '../progress/day';
import { cardToRow, rowToCard } from './cardRow';
import { Rating, State, type Grade, type Scheduler } from './scheduler';

/** XP for a review that wasn't forgotten (Hard, Good or Easy). Again earns nothing. */
export const REVIEW_XP = 1;
/** A review counts at most this long towards today's study time (someone who walked away mid-card). */
export const MAX_REVIEW_SECONDS = 60;

export interface ReviewInput {
  cardId: string;
  grade: Grade;
  now: Date;
  /** IANA zone for the calendar day; the browser's when null. */
  timeZone: string | null;
  /** Time from showing the card to rating it. */
  durationMs: number | null;
  scheduler: Scheduler;
  /** Review log id; random by default (tests pass a fixed one). */
  id?: string;
  /** XP to award instead of the usual REVIEW_XP (Again still earns nothing). */
  xp?: number;
}

export interface ReviewResult {
  row: CardStateRow;
  log: ReviewLogRow;
  xp: number;
}

export class CardNotScheduled extends Error {}

export async function recordReview(db: KeoDb, owner: Owner, input: ReviewInput): Promise<ReviewResult> {
  const { cardId, grade, now, timeZone, durationMs, scheduler } = input;
  const iso = now.toISOString();
  return db.transaction('rw', [db.card_states, db.review_log, db.daily_stats], async () => {
    const before = await db.card_states.get([owner, cardId]);
    if (!before) throw new CardNotScheduled(cardId);
    const { card, log } = scheduler.review(rowToCard(before), grade, now);

    const row = cardToRow(cardId, before.card_version, card, iso);
    await db.card_states.put({ ...row, owner });

    const duration = durationMs === null ? null : Math.max(0, Math.round(durationMs));
    const logRow: ReviewLogRow = {
      id: input.id ?? crypto.randomUUID(),
      card_id: cardId,
      rating: log.rating,
      state: log.state,
      due: log.due.toISOString(),
      stability: log.stability,
      difficulty: log.difficulty,
      elapsed_days: log.elapsed_days,
      last_elapsed_days: log.last_elapsed_days,
      scheduled_days: log.scheduled_days,
      learning_steps: log.learning_steps,
      review: log.review.toISOString(),
      duration_ms: duration,
    };
    await db.review_log.add({ ...logRow, owner });

    const xp = grade === Rating.Again ? 0 : (input.xp ?? REVIEW_XP);
    await addToDailyStats(
      db,
      owner,
      localDay(now, timeZone),
      {
        xp,
        reviews: 1,
        new_cards: before.state === State.New ? 1 : 0,
        seconds: duration === null ? 0 : Math.min(MAX_REVIEW_SECONDS, Math.round(duration / 1000)),
      },
      iso,
    );
    return { row, log: logRow, xp };
  });
}
