// Row shapes shared by IndexedDB (src/db/localDb.ts) and Supabase Postgres
// (supabase/migrations/*_progress_tables.sql). Column names stay snake_case so a row moves between
// the two without mapping. Timestamps are ISO strings; `day` is a local 'YYYY-MM-DD'.

export interface CardStateRow {
  card_id: string;
  card_version: number;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: string | null;
  updated_at: string;
}

export interface LessonProgressRow {
  lesson_id: string;
  lesson_version: number;
  status: 'in_progress' | 'completed';
  step: string | null;
  xp: number;
  completed_at: string | null;
  updated_at: string;
}

export interface SubmissionRow {
  problem_id: string;
  language: 'cpp' | 'python';
  code: string;
  status: 'accepted' | 'wrong_answer' | 'compile_error' | 'runtime_error' | 'timeout' | null;
  solved_at: string | null;
  /** Hint tiers revealed in the current attempt (0–3). */
  hints_used: number;
  /** When the learner last gave up and showed the solution; null otherwise. */
  gave_up_at: string | null;
  updated_at: string;
}

export interface ReviewLogRow {
  id: string;
  card_id: string;
  rating: number;
  state: number;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  last_elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  review: string;
  duration_ms: number | null;
}

export interface DailyStatsRow {
  day: string;
  xp: number;
  reviews: number;
  new_cards: number;
  lessons_completed: number;
  seconds: number;
  /** The daily goal was reached this day (only ever turns on; streaks count these days). */
  goal_met: boolean;
  updated_at: string;
}

export interface TableRows {
  card_states: CardStateRow;
  lesson_progress: LessonProgressRow;
  submissions: SubmissionRow;
  review_log: ReviewLogRow;
  daily_stats: DailyStatsRow;
}

export type TableName = keyof TableRows;
export const TABLE_NAMES: readonly TableName[] = [
  'card_states',
  'lesson_progress',
  'submissions',
  'review_log',
  'daily_stats',
];

/** Columns (besides the owner/user) that identify a row. */
export const ROW_KEY: { [T in TableName]: readonly (keyof TableRows[T] & string)[] } = {
  card_states: ['card_id'],
  lesson_progress: ['lesson_id'],
  submissions: ['problem_id', 'language'],
  review_log: ['id'],
  daily_stats: ['day'],
};

/** Who a local row belongs to: a Supabase user id, or the guest on this device. */
export type Owner = string;
export const GUEST: Owner = 'guest';

export type LocalRow<T extends TableName> = TableRows[T] & { owner: Owner };

/** Tables whose rows are pushed whole (newest wins; review_log only ever appends). */
export type RowTable = Exclude<TableName, 'daily_stats'>;
export const ROW_TABLES: readonly RowTable[] = ['card_states', 'lesson_progress', 'submissions', 'review_log'];

export type DailyCounterName = 'xp' | 'reviews' | 'new_cards' | 'lessons_completed' | 'seconds';
export const DAILY_COUNTERS: readonly DailyCounterName[] = [
  'xp',
  'reviews',
  'new_cards',
  'lessons_completed',
  'seconds',
];

/**
 * A change waiting to be pushed (src/sync). Signed-in owners only: a guest's progress stays on the device until
 * sign-in uploads it.
 *  - `row`: the row with this key changed; the push sends whatever the row holds by then.
 *  - `delta`: an increment to a day's counters, applied once on the server by its id.
 */
export type OutboxEntry =
  | {
      seq?: number;
      owner: Owner;
      kind: 'row';
      table: RowTable;
      /** rowKey(table, row), e.g. "two-sum|cpp". */
      key: string;
      /** The row's key column values, for reading it back. */
      pk: string[];
    }
  | {
      seq?: number;
      owner: Owner;
      kind: 'delta';
      table: 'daily_stats';
      /** The day. */
      key: string;
      id: string;
      /** 'add' the counters, or keep the larger of each ('max': uploads of whole days, imports). */
      mode: 'add' | 'max';
      counters: Record<DailyCounterName, number>;
      /** The daily goal when the increment was made; null when not known (whole-day uploads rely on goal_met). */
      goal: number | null;
      /** The day was met on this device after the increment. */
      goal_met: boolean;
    };

/** Where the last pull of a table got to, per owner. */
export interface SyncCursor {
  owner: Owner;
  table: TableName;
  /** The newest server synced_at seen. */
  cursor: string;
}
