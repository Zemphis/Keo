// Which card to review next, Anki-style. Pure functions over card_states rows, so the review screen, the status
// bar and the sidebar all agree on what "due" means.
//
//  * Learning (and relearning) cards come back minutes after a miss. One that is due now is shown before anything
//    else; one due later today counts as due but waits for its time.
//  * Review cards are due on the calendar day of their due date (in the profile's time zone), so a morning session
//    also picks up cards that fall due in the afternoon. Each day at most `reviewsPerDay` of them are shown, most
//    overdue first.
//  * New cards (lessons completed, never reviewed) are introduced at most `newPerDay` a day, oldest lesson first.
//  * Review and new cards are mixed together, and shuffled in a fixed order for the day, so tracks interleave.
//  * When only learning cards due later are left, one due within LEARN_AHEAD_MS is shown early; otherwise the
//    session waits for the earliest.
import { localDay } from '../progress/day';
import type { CardStateRow, ReviewLogRow } from '../db/types';
import { State } from './scheduler';

/** How far ahead a learning card may be shown early when nothing else is left (Anki's default: 20 minutes). */
export const LEARN_AHEAD_MS = 20 * 60_000;

export interface QueueLimits {
  newPerDay: number;
  reviewsPerDay: number;
}

/** What was already done today (from the review log), which the daily limits count against. */
export interface TodayCounts {
  /** Cards reviewed for the first time today. */
  newDone: number;
  /** Reviews of cards in the Review state today (learning steps don't count). */
  reviewsDone: number;
}

export type QueueKind = 'new' | 'learning' | 'review';

export function kindOf(row: Pick<CardStateRow, 'state'>): QueueKind {
  if (row.state === State.New) return 'new';
  if (row.state === State.Review) return 'review';
  return 'learning';
}

export interface QueueContext {
  now: Date;
  /** IANA zone for calendar days; the browser's when null. */
  timeZone: string | null;
  limits: QueueLimits;
  today: TodayCounts;
  /** Cards to leave out (e.g. ones whose content no longer exists). */
  exclude?: ReadonlySet<string>;
}

export interface ReviewPlan {
  /** The card to show now, or null when nothing can be shown yet. */
  next: CardStateRow | null;
  /** When `next` is null but learning cards are still due today: when the earliest comes due. */
  waitUntil: Date | null;
  /** Cards still to see today, by kind (the "12 · 3 · 40" counts above the card). */
  learning: CardStateRow[];
  reviews: CardStateRow[];
  news: CardStateRow[];
}

/** Small stable string hash (FNV-1a), for the day's shuffle. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const byDue = (a: CardStateRow, b: CardStateRow) =>
  a.due < b.due ? -1 : a.due > b.due ? 1 : a.card_id < b.card_id ? -1 : a.card_id > b.card_id ? 1 : 0;

/**
 * Spreads `b` evenly through `a`, keeping each list's own order. `aDone`/`bDone` say how many of each were already
 * shown today, so recomputing after every card keeps the same mix instead of pushing `b` to the end.
 */
export function interleave<T>(a: readonly T[], b: readonly T[], aDone = 0, bDone = 0): T[] {
  const tagged = [
    ...a.map((v, i) => ({ v, at: (aDone + i + 0.5) / (aDone + a.length), tie: 0 })),
    ...b.map((v, i) => ({ v, at: (bDone + i + 0.5) / (bDone + b.length), tie: 1 })),
  ];
  return tagged.sort((x, y) => x.at - y.at || x.tie - y.tie).map((t) => t.v);
}

export function planReviews(rows: readonly CardStateRow[], ctx: QueueContext): ReviewPlan {
  const { now, timeZone, limits, today, exclude } = ctx;
  const day = localDay(now, timeZone);
  const dueToday = (r: CardStateRow) => localDay(new Date(r.due), timeZone) <= day;

  const learning: CardStateRow[] = [];
  const reviewPool: CardStateRow[] = [];
  const newPool: CardStateRow[] = [];
  for (const r of rows) {
    if (exclude?.has(r.card_id)) continue;
    const kind = kindOf(r);
    if (kind === 'new') newPool.push(r);
    else if (dueToday(r)) (kind === 'review' ? reviewPool : learning).push(r);
  }
  learning.sort(byDue);

  const reviewRoom = Math.max(0, limits.reviewsPerDay - today.reviewsDone);
  const newRoom = Math.max(0, limits.newPerDay - today.newDone);
  const reviews = reviewPool.sort(byDue).slice(0, reviewRoom);
  const news = newPool.sort(byDue).slice(0, newRoom);

  const shuffled = (list: CardStateRow[]) =>
    [...list].sort((a, b) => hash(`${day}:${a.card_id}`) - hash(`${day}:${b.card_id}`));
  const main = interleave(shuffled(reviews), news, today.reviewsDone, today.newDone);

  const t = now.getTime();
  const learningNow = learning.find((r) => new Date(r.due).getTime() <= t);
  const learningSoon = learning.find((r) => new Date(r.due).getTime() <= t + LEARN_AHEAD_MS);
  const next = learningNow ?? main[0] ?? learningSoon ?? null;
  const waitUntil = !next && learning.length ? new Date(learning[0].due) : null;
  return { next, waitUntil, learning, reviews, news };
}

/** Cards left to see today across all kinds (the status bar's "due" count). */
export function dueCount(plan: Pick<ReviewPlan, 'learning' | 'reviews' | 'news'>): number {
  return plan.learning.length + plan.reviews.length + plan.news.length;
}

/** Today's counts for the daily limits, from recent review log rows (older rows are ignored). */
export function countToday(
  logs: readonly Pick<ReviewLogRow, 'card_id' | 'state' | 'review'>[],
  now: Date,
  timeZone: string | null,
): TodayCounts {
  const day = localDay(now, timeZone);
  const fresh = new Set<string>();
  let reviewsDone = 0;
  for (const l of logs) {
    if (localDay(new Date(l.review), timeZone) !== day) continue;
    if (l.state === State.New) fresh.add(l.card_id);
    else if (l.state === State.Review) reviewsDone++;
  }
  return { newDone: fresh.size, reviewsDone };
}

/** The lesson a card belongs to (card ids are `<lesson-id>:<slug>`). */
export function lessonIdOf(cardId: string): string {
  const i = cardId.indexOf(':');
  return i < 0 ? cardId : cardId.slice(0, i);
}
