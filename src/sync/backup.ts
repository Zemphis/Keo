// Progress backups: `keo-progress-YYYY-MM-DD.json` with { schemaVersion, exportedAt, appVersion, data }.
// Export reads the current owner's rows on this device. Import checks the file with zod and merges it in:
// newer rows win (incomingWins), reviews already present are skipped, and each day keeps the larger of each
// counter, so importing the same file twice changes nothing. A signed-in owner's imported changes go through the
// outbox like any other change.
import { z } from 'zod';
import { progressScope, wholeDay, type KeoDb } from '../db/localDb';
import { incomingWins } from '../db/merge';
import {
  DAILY_COUNTERS,
  GUEST,
  ROW_KEY,
  TABLE_NAMES,
  type DailyStatsRow,
  type LocalRow,
  type Owner,
  type RowTable,
  type TableName,
  type TableRows,
} from '../db/types';
import { markChanged } from './outbox';

export const BACKUP_SCHEMA_VERSION = 1;

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'not a date');
const id = z.string().min(1).max(200);
const int = z.number().int();
const count = int.min(0);

const schemas = {
  card_states: z.object({
    card_id: id,
    card_version: int,
    due: iso,
    stability: z.number(),
    difficulty: z.number(),
    elapsed_days: int,
    scheduled_days: int,
    learning_steps: int,
    reps: count,
    lapses: count,
    state: int.min(0).max(3),
    last_review: iso.nullable(),
    updated_at: iso,
  }),
  lesson_progress: z.object({
    lesson_id: id,
    lesson_version: int,
    status: z.enum(['in_progress', 'completed']),
    step: z.string().max(100).nullable(),
    xp: count,
    completed_at: iso.nullable(),
    updated_at: iso,
  }),
  submissions: z.object({
    problem_id: id,
    language: z.enum(['cpp', 'python']),
    code: z.string().max(100_000),
    status: z.enum(['accepted', 'wrong_answer', 'compile_error', 'runtime_error', 'timeout']).nullable(),
    solved_at: iso.nullable(),
    hints_used: int.min(0).max(3).default(0),
    gave_up_at: iso.nullable().default(null),
    updated_at: iso,
  }),
  review_log: z.object({
    id: z.uuid(),
    card_id: id,
    rating: int.min(1).max(4),
    state: int.min(0).max(3),
    due: iso,
    stability: z.number(),
    difficulty: z.number(),
    elapsed_days: int,
    last_elapsed_days: int,
    scheduled_days: int,
    learning_steps: int,
    review: iso,
    duration_ms: count.nullable(),
  }),
  daily_stats: z.object({
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    xp: count,
    reviews: count,
    new_cards: count,
    lessons_completed: count,
    seconds: count,
    goal_met: z.boolean().default(false),
    updated_at: iso,
  }),
} satisfies { [T in TableName]: z.ZodType };

const backupSchema = z.object({
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: iso,
  appVersion: z.string(),
  data: z.object({
    card_states: z.array(schemas.card_states).default([]),
    lesson_progress: z.array(schemas.lesson_progress).default([]),
    submissions: z.array(schemas.submissions).default([]),
    review_log: z.array(schemas.review_log).default([]),
    daily_stats: z.array(schemas.daily_stats).default([]),
  }),
});

export type Backup = {
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: { [T in TableName]: TableRows[T][] };
};

const strip = <T extends TableName>({ owner: _owner, ...row }: LocalRow<T>) => row as unknown as TableRows[T];

export async function buildBackup(db: KeoDb, owner: Owner, appVersion: string, now = new Date()): Promise<Backup> {
  const data = {} as Backup['data'];
  for (const table of TABLE_NAMES) {
    const rows = (await db.table(table).where('owner').equals(owner).toArray()) as LocalRow<typeof table>[];
    (data as Record<TableName, unknown[]>)[table] = rows.map(strip);
  }
  return { schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: now.toISOString(), appVersion, data };
}

export const backupFileName = (now = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `keo-progress-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
};

export class BackupError extends Error {
  override name = 'BackupError';
}

/** Parses and checks a backup file's text. Throws BackupError with a readable reason. */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BackupError("This file isn't JSON. Choose a keo-progress-….json file exported from Keo.");
  }
  const version = (json as { schemaVersion?: unknown } | null)?.schemaVersion;
  if (typeof version === 'number' && version > BACKUP_SCHEMA_VERSION)
    throw new BackupError('This backup was made by a newer version of Keo. Reload the app and try again.');
  const result = backupSchema.safeParse(json);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new BackupError(
      `This isn't a valid Keo backup (${first.path.join('.') || 'file'}: ${first.message.toLowerCase()}).`,
    );
  }
  return result.data as Backup;
}

export type ImportSummary = Record<TableName, number>;

/** Merges a backup into `owner`'s progress. Returns how many rows changed per table. */
export async function importBackup(db: KeoDb, owner: Owner, backup: Backup): Promise<ImportSummary> {
  const summary = Object.fromEntries(TABLE_NAMES.map((t) => [t, 0])) as ImportSummary;
  await db.transaction('rw', progressScope(db), async () => {
    for (const table of ['card_states', 'lesson_progress', 'submissions'] as const)
      summary[table] = await importRows(db, owner, table, backup.data[table]);

    const logs = backup.data.review_log;
    const have = await db.review_log.bulkGet(logs.map((r) => r.id));
    const fresh = logs.filter((_, i) => !have[i]);
    await db.review_log.bulkAdd(fresh.map((r) => ({ ...r, owner })));
    await markChanged(db, owner, 'review_log', fresh);
    summary.review_log = fresh.length;

    for (const d of backup.data.daily_stats) {
      const cur = await db.daily_stats.get([owner, d.day]);
      const next: DailyStatsRow = cur ? strip(cur) : { ...d };
      let changed = !cur;
      for (const c of DAILY_COUNTERS)
        if (d[c] > next[c]) {
          next[c] = d[c];
          changed = true;
        }
      if (d.goal_met && !next.goal_met) {
        next.goal_met = true;
        changed = true;
      }
      if (!changed) continue;
      await db.daily_stats.put({ ...next, owner });
      if (owner !== GUEST) await db.outbox.add(wholeDay(owner, d, 'max'));
      summary.daily_stats++;
    }
  });
  return summary;
}

async function importRows<T extends Exclude<RowTable, 'review_log'>>(
  db: KeoDb,
  owner: Owner,
  table: T,
  rows: TableRows[T][],
): Promise<number> {
  const t = db.table(table);
  const keys = rows.map((r) => [
    owner,
    ...ROW_KEY[table].map((k) => String((r as unknown as Record<string, unknown>)[k])),
  ]);
  const current = (await t.bulkGet(keys)) as (LocalRow<T> | undefined)[];
  const winners = rows.filter((r, i) => !current[i] || incomingWins(table, r, strip(current[i]!)));
  await t.bulkPut(winners.map((r) => ({ ...r, owner })));
  await markChanged(db, owner, table, winners);
  return winners.length;
}

/** "3 lessons, 40 cards, 120 reviews" for a toast. */
export function describeImport(s: ImportSummary): string {
  const parts: string[] = [];
  const add = (n: number, one: string, many: string) => n && parts.push(`${n} ${n === 1 ? one : many}`);
  add(s.lesson_progress, 'lesson', 'lessons');
  add(s.card_states, 'card', 'cards');
  add(s.submissions, 'solution', 'solutions');
  add(s.review_log, 'review', 'reviews');
  add(s.daily_stats, 'day', 'days');
  return parts.length ? parts.join(', ') : 'nothing new';
}
