import type { DailyStatsRow, TableName, TableRows } from './types';
import { ROW_KEY } from './types';

/** A stable string key for a row within its table, e.g. "two-sum|cpp" for a submission. */
export function rowKey<T extends TableName>(table: T, row: TableRows[T]): string {
  return ROW_KEY[table].map((k) => String((row as unknown as Record<string, unknown>)[k])).join('|');
}

/** Compares instants, not strings: Postgres returns "+00:00" where the browser writes "Z". */
const time = (iso: string) => Date.parse(iso);

const COUNTERS = ['xp', 'reviews', 'new_cards', 'lessons_completed', 'seconds'] as const;

/**
 * Daily stats from two sources (guest progress and the account) describe different activity on the
 * same day, so they add up rather than one replacing the other.
 */
export function sumDailyStats(a: DailyStatsRow, b: DailyStatsRow): DailyStatsRow {
  const out = { ...a, updated_at: time(a.updated_at) >= time(b.updated_at) ? a.updated_at : b.updated_at };
  for (const c of COUNTERS) out[c] = a[c] + b[c];
  out.goal_met = !!a.goal_met || !!b.goal_met;
  return out;
}

/**
 * Whether an incoming version of a mutable row should replace the current one: the newer `updated_at` wins (a tie
 * keeps the current row), except that a completed lesson is never replaced by an unfinished one and a completion
 * always lands. The server applies the same rule (sync_row() in the sync migration).
 */
export function incomingWins<T extends TableName>(table: T, incoming: TableRows[T], current: TableRows[T]): boolean {
  if (table === 'lesson_progress') {
    const a = (incoming as TableRows['lesson_progress']).status;
    const b = (current as TableRows['lesson_progress']).status;
    if (b === 'completed' && a !== 'completed') return false;
    if (a === 'completed' && b !== 'completed') return true;
  }
  return time((incoming as { updated_at: string }).updated_at) > time((current as { updated_at: string }).updated_at);
}

/**
 * Combines `incoming` rows with what `existing` already holds, by row key:
 *  - daily_stats: counters are summed;
 *  - review_log: append-only, so a row already present is skipped;
 *  - everything else: see incomingWins.
 * Returns only the rows that need writing.
 */
export function mergeIncoming<T extends TableName>(
  table: T,
  incoming: TableRows[T][],
  existing: TableRows[T][],
): TableRows[T][] {
  const have = new Map(existing.map((r) => [rowKey(table, r), r]));
  const out: TableRows[T][] = [];
  for (const row of incoming) {
    const current = have.get(rowKey(table, row));
    if (!current) out.push(row);
    else if (table === 'daily_stats')
      out.push(sumDailyStats(current as DailyStatsRow, row as DailyStatsRow) as TableRows[T]);
    else if (table === 'review_log') continue;
    else if (incomingWins(table, row, current)) out.push(row);
  }
  return out;
}
