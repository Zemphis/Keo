// Numbers for the stats page and card browser, computed from card_states and review_log rows. Pure functions.
import type { CardStateRow, ReviewLogRow } from '../db/types';
import { localDay } from '../progress/day';
import { Rating, State } from './scheduler';

/** A review card counts as mature once its interval reaches three weeks (Anki's convention). */
export const MATURE_DAYS = 21;

/** 'YYYY-MM-DD' plus `n` calendar days (no time zone involved: pure date arithmetic). */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The last `count` days ending today, oldest first. */
export function lastDays(now: Date, timeZone: string | null, count: number): string[] {
  const today = localDay(now, timeZone);
  return Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
}

export type RatingCounts = [again: number, hard: number, good: number, easy: number];

export interface DayReviews {
  day: string;
  counts: RatingCounts;
}

/** Reviews per day by rating, for each of the last `count` days. */
export function reviewsPerDay(
  logs: readonly Pick<ReviewLogRow, 'review' | 'rating'>[],
  now: Date,
  timeZone: string | null,
  count: number,
): DayReviews[] {
  const days = lastDays(now, timeZone, count);
  const byDay = new Map(days.map((d) => [d, [0, 0, 0, 0] as RatingCounts]));
  for (const l of logs) {
    const counts = byDay.get(localDay(new Date(l.review), timeZone));
    if (counts && l.rating >= Rating.Again && l.rating <= Rating.Easy) counts[l.rating - 1]++;
  }
  return days.map((day) => ({ day, counts: byDay.get(day)! }));
}

export interface Retention {
  /** Reviews of cards in the Review state. */
  reviews: number;
  /** Of those, how many weren't forgotten (not Again). */
  passed: number;
}

/**
 * True retention since `since`: of the reviews of cards that had graduated (Review state), the share that weren't
 * forgotten. Split by young/mature on the interval the card had when it was reviewed.
 */
export function retention(
  logs: readonly Pick<ReviewLogRow, 'review' | 'rating' | 'state' | 'scheduled_days'>[],
  since: Date,
): { young: Retention; mature: Retention; all: Retention } {
  const young = { reviews: 0, passed: 0 };
  const mature = { reviews: 0, passed: 0 };
  const t = since.getTime();
  for (const l of logs) {
    if (l.state !== State.Review || new Date(l.review).getTime() < t) continue;
    const bucket = l.scheduled_days >= MATURE_DAYS ? mature : young;
    bucket.reviews++;
    if (l.rating !== Rating.Again) bucket.passed++;
  }
  return {
    young,
    mature,
    all: { reviews: young.reviews + mature.reviews, passed: young.passed + mature.passed },
  };
}

/** Cards coming due on each of the next `count` days (today first; overdue cards count as today). New cards excluded. */
export function dueForecast(
  rows: readonly Pick<CardStateRow, 'due' | 'state'>[],
  now: Date,
  timeZone: string | null,
  count: number,
): { day: string; due: number }[] {
  const today = localDay(now, timeZone);
  const days = Array.from({ length: count }, (_, i) => addDays(today, i));
  const byDay = new Map(days.map((d) => [d, 0]));
  for (const r of rows) {
    if (r.state === State.New) continue;
    const day = localDay(new Date(r.due), timeZone);
    const key = day < today ? today : day;
    if (byDay.has(key)) byDay.set(key, byDay.get(key)! + 1);
  }
  return days.map((day) => ({ day, due: byDay.get(day)! }));
}

export type Maturity = 'new' | 'learning' | 'young' | 'mature';
export const MATURITIES: readonly Maturity[] = ['new', 'learning', 'young', 'mature'];

export function maturityOf(row: Pick<CardStateRow, 'state' | 'scheduled_days'>): Maturity {
  if (row.state === State.New) return 'new';
  if (row.state === State.Review) return row.scheduled_days >= MATURE_DAYS ? 'mature' : 'young';
  return 'learning';
}

export type MaturityCounts = Record<Maturity, number>;

/** Card counts by maturity, per group (e.g. track) and in total. */
export function countByMaturity<R extends Pick<CardStateRow, 'state' | 'scheduled_days'>>(
  rows: readonly R[],
  groupOf: (row: R) => string,
): { total: MaturityCounts; groups: Map<string, MaturityCounts> } {
  const empty = (): MaturityCounts => ({ new: 0, learning: 0, young: 0, mature: 0 });
  const total = empty();
  const groups = new Map<string, MaturityCounts>();
  for (const r of rows) {
    const m = maturityOf(r);
    total[m]++;
    const g = groupOf(r);
    if (!groups.has(g)) groups.set(g, empty());
    groups.get(g)![m]++;
  }
  return { total, groups };
}
