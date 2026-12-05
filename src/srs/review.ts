// Recording one review: the card's new FSRS state, an append-only review_log row and today's counters, in one
// IndexedDB transaction under the current owner (queued in the outbox for sync). The last review can be undone
// while it hasn't been pushed yet.
import { progressScope, type KeoDb } from '../db/localDb';
import {
  DAILY_COUNTERS,
  GUEST,
  type CardStateRow,
  type DailyStatsRow,
  type Owner,
  type ReviewLogRow,
} from '../db/types';
import { addToDailyStats, type DailyCounters } from '../progress/dailyStats';
import { goalFor } from '../progress/goal';
import { entriesFor, markChanged } from '../sync/outbox';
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
  undo: ReviewUndo;
}

/** What undoing a review needs: the card as it was, and what the review added. */
export interface ReviewUndo {
  before: CardStateRow;
  logId: string;
  day: string;
  added: DailyCounters;
  dailyBefore: DailyStatsRow | undefined;
  deltaId: string | null;
}

export class CardNotScheduled extends Error {}

export async function recordReview(db: KeoDb, owner: Owner, input: ReviewInput): Promise<ReviewResult> {
  const { cardId, grade, now, timeZone, durationMs, scheduler } = input;
  const iso = now.toISOString();
  return db.transaction('rw', progressScope(db), async () => {
    const before = await db.card_states.get([owner, cardId]);
    if (!before) throw new CardNotScheduled(cardId);
    const { card, log } = scheduler.review(rowToCard(before), grade, now);

    const row = cardToRow(cardId, before.card_version, card, iso);
    await db.card_states.put({ ...row, owner });
    await markChanged(db, owner, 'card_states', [row]);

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
    await markChanged(db, owner, 'review_log', [logRow]);

    const xp = grade === Rating.Again ? 0 : (input.xp ?? REVIEW_XP);
    const day = localDay(now, timeZone);
    const added: DailyCounters = {
      xp,
      reviews: 1,
      new_cards: before.state === State.New ? 1 : 0,
      lessons_completed: 0,
      seconds: duration === null ? 0 : Math.min(MAX_REVIEW_SECONDS, Math.round(duration / 1000)),
    };
    const daily = await addToDailyStats(db, owner, day, added, iso);
    const { owner: _owner, ...beforeRow } = before;
    return {
      row,
      log: logRow,
      xp,
      undo: { before: beforeRow, logId: logRow.id, day, added, dailyBefore: daily.before, deltaId: daily.deltaId },
    };
  });
}

/**
 * Takes back a review: the card goes back to its earlier state, the review_log row is removed and today's counters
 * drop by what it added. For a signed-in owner that's only possible while the review is still in the outbox (the
 * log on the server is append-only): returns false once it has been pushed. Run it under the sync lock
 * (withSyncLock) so a push can't be halfway through sending it.
 */
export async function undoReview(db: KeoDb, owner: Owner, undo: ReviewUndo, now = new Date()): Promise<boolean> {
  return db.transaction('rw', progressScope(db), async () => {
    const log = await db.review_log.get(undo.logId);
    if (!log || log.owner !== owner) return false;
    if (owner !== GUEST) {
      const logEntry = await entriesFor(db, owner, 'review_log', undo.logId).first();
      const delta = undo.deltaId
        ? (await entriesFor(db, owner, 'daily_stats', undo.day).toArray()).find(
            (e) => e.kind === 'delta' && e.id === undo.deltaId,
          )
        : null;
      if (!logEntry || (undo.deltaId && !delta)) return false;
      await entriesFor(db, owner, 'review_log', undo.logId).delete();
      if (delta?.seq !== undefined) await db.outbox.delete(delta.seq);
    }
    await db.review_log.delete(undo.logId);

    // A newer updated_at, so the restored state also wins over a copy of the review that reached another device.
    const restored: CardStateRow = { ...undo.before, updated_at: now.toISOString() };
    await db.card_states.put({ ...restored, owner });
    await markChanged(db, owner, 'card_states', [restored]);

    const day = await db.daily_stats.get([owner, undo.day]);
    if (day) {
      const next = { ...day, updated_at: now.toISOString() };
      for (const c of DAILY_COUNTERS) next[c] = Math.max(0, day[c] - undo.added[c]);
      next.goal_met = !!undo.dailyBefore?.goal_met || next.xp >= goalFor(owner);
      await db.daily_stats.put(next);
    }
    return true;
  });
}
