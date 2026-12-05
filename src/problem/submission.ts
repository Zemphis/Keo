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
  return { owner, problem_id: problemId, language: LANGUAGE, code, status: null, solved_at: null, updated_at: iso };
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
