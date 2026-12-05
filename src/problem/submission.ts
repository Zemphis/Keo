// The learner's code and result for a problem on this device (the submissions table). Writes go to IndexedDB under
// the current owner; the Phase 7 sync engine pushes signed-in users' rows to Supabase.
import type { KeoDb } from '../db/localDb';
import type { LocalRow, Owner, SubmissionRow } from '../db/types';
import type { ProblemOutcome } from '../runner/problemRun';

export type SubmissionStatus = NonNullable<SubmissionRow['status']>;
type Row = LocalRow<'submissions'>;

/** Longest code the submissions table accepts. */
export const MAX_CODE_LENGTH = 100_000;
const LANGUAGE = 'cpp';

export async function getSubmission(db: KeoDb, owner: Owner, problemId: string): Promise<Row | undefined> {
  return db.submissions.get([owner, problemId, LANGUAGE]);
}

function blank(owner: Owner, problemId: string, code: string, iso: string): Row {
  return {
    owner,
    problem_id: problemId,
    language: LANGUAGE,
    code,
    status: null,
    solved_at: null,
    hints_used: 0,
    gave_up_at: null,
    updated_at: iso,
  };
}

/** Saves the editor's code. Leaves the last result alone. */
export async function saveCode(db: KeoDb, owner: Owner, problemId: string, code: string, now = new Date()) {
  const iso = now.toISOString();
  const clipped = code.slice(0, MAX_CODE_LENGTH);
  await db.transaction('rw', db.submissions, async () => {
    const row = await getSubmission(db, owner, problemId);
    if (row?.code === clipped) return;
    await db.submissions.put({ ...(row ?? blank(owner, problemId, clipped, iso)), code: clipped, updated_at: iso });
  });
}

/** The stored status for a Submit outcome (the table has no separate output-limit status). */
export function statusOf(outcome: ProblemOutcome): SubmissionStatus {
  return outcome === 'output_limit' ? 'runtime_error' : outcome;
}

/** Records a Submit: the code that was submitted and its result. The first accepted Submit sets solved_at. */
export async function recordSubmit(
  db: KeoDb,
  owner: Owner,
  problemId: string,
  code: string,
  outcome: ProblemOutcome,
  now = new Date(),
): Promise<Row> {
  const iso = now.toISOString();
  const clipped = code.slice(0, MAX_CODE_LENGTH);
  return db.transaction('rw', db.submissions, async () => {
    const row = (await getSubmission(db, owner, problemId)) ?? blank(owner, problemId, clipped, iso);
    const next: Row = {
      ...row,
      code: clipped,
      status: statusOf(outcome),
      solved_at: row.solved_at ?? (outcome === 'accepted' ? iso : null),
      updated_at: iso,
    };
    await db.submissions.put(next);
    return next;
  });
}

/** XP for the first accepted Submit without hints, and with any hint shown. Nothing after giving up. */
export const SOLVE_XP = 15;
export const SOLVE_XP_HINTED = 10;

/** The problem's three hint tiers. */
export const HINT_TIERS = 3;

/** Reveals hint tiers up to `count` (never hides one already shown). Returns how many are now shown. */
export async function revealHints(
  db: KeoDb,
  owner: Owner,
  problemId: string,
  code: string,
  count: number,
  now = new Date(),
) {
  const iso = now.toISOString();
  return db.transaction('rw', db.submissions, async () => {
    const row =
      (await getSubmission(db, owner, problemId)) ?? blank(owner, problemId, code.slice(0, MAX_CODE_LENGTH), iso);
    const shown = Math.min(HINT_TIERS, Math.max(row.hints_used ?? 0, count));
    if (shown !== row.hints_used) await db.submissions.put({ ...row, hints_used: shown, updated_at: iso });
    return shown;
  });
}

/** Whether the editorial and reference solution are shown: after solving or giving up. */
export function solutionUnlocked(row: Pick<Row, 'solved_at' | 'gave_up_at'> | null | undefined): boolean {
  return !!row && (!!row.solved_at || !!row.gave_up_at);
}

/** Giving up is offered once the learner has submitted at least once or seen every hint. */
export function canGiveUp(row: Pick<Row, 'status' | 'hints_used' | 'solved_at' | 'gave_up_at'> | null | undefined) {
  return !!row && !solutionUnlocked(row) && (row.status !== null || (row.hints_used ?? 0) >= HINT_TIERS);
}

/** Gives up on the problem: the solution unlocks. */
export async function giveUp(db: KeoDb, owner: Owner, problemId: string, now = new Date()): Promise<Row | null> {
  const iso = now.toISOString();
  return db.transaction('rw', db.submissions, async () => {
    const row = await getSubmission(db, owner, problemId);
    if (!row || !canGiveUp(row)) return null;
    const next = { ...row, gave_up_at: iso, updated_at: iso };
    await db.submissions.put(next);
    return next;
  });
}
