// The learner's work on a problem on this device: the submissions row (code, last result, hints, give-up), XP
// for solving, and the problem's place in the review queue. Writes go to IndexedDB under the current owner; the
// Phase 7 sync engine pushes signed-in users' rows to Supabase.
//
// A problem becomes a review item the first time it is solved or given up on: a card_states row with id
// `<lesson-id>:problem`, scheduled by FSRS without minute-scale learning steps (so its shortest interval is a day).
// When it comes due, the review queue offers to re-solve it from scratch ("re-solve mode"): accepted without hints
// is Good, accepted with hints Hard, giving up Again. Outside re-solve mode, Submits never touch the schedule.
//
// Code, hints and the last result are kept per language (a submissions row per problem and language). The review
// item, solve XP and the unlocked solution belong to the problem: solving it in one language counts for both.
import { LANGUAGES, type Language } from '../content/language';
import { progressScope, type KeoDb } from '../db/localDb';
import type { CardStateRow, LocalRow, Owner, SubmissionRow } from '../db/types';
import { addToDailyStats } from '../progress/dailyStats';
import { localDay } from '../progress/day';
import type { ProblemOutcome } from '../runner/problemRun';
import { cardToRow } from '../srs/cardRow';
import { recordReview } from '../srs/review';
import { createScheduler, newCard, Rating, type Grade, type Scheduler } from '../srs/scheduler';
import { markChanged } from '../sync/outbox';

export type SubmissionStatus = NonNullable<SubmissionRow['status']>;
type Row = LocalRow<'submissions'>;

/** Longest code the submissions table accepts. */
export const MAX_CODE_LENGTH = 100_000;

/** The problem's three hint tiers. */
export const HINT_TIERS = 3;
/** XP for the first accepted Submit without hints, and with any hint shown. Nothing after giving up. */
export const SOLVE_XP = 15;
export const SOLVE_XP_HINTED = 10;
/** XP for re-solving a problem that came due in the review queue. */
export const RESOLVE_XP = 5;

/** The review item for a lesson's problem. Card ids are `<lesson-id>:<slug>`; the slug `problem` is reserved. */
export const problemItemId = (lessonId: string) => `${lessonId}:problem`;
export const isProblemItem = (cardId: string) => cardId.endsWith(':problem');

/** The scheduler for problems: FSRS without the minute-scale learning steps. */
export const createProblemScheduler = (fuzz = true) => createScheduler({ shortTerm: false, fuzz });

/** What the workspace knows about the problem it is recording for. */
export interface ProblemRef {
  id: string;
  lessonId: string;
  version: number;
  language: Language;
}

export interface AttemptContext {
  now: Date;
  /** IANA zone for the calendar day; the browser's when null. */
  timeZone: string | null;
  scheduler: Scheduler;
  /** A re-solve from the review queue: its result is graded as a review of the problem when it is due. */
  resolving: boolean;
}

export interface AttemptResult {
  row: Row;
  /** XP earned by this action: solving for the first time, or re-solving a due problem. */
  xp: number;
  /** The first accepted Submit for this problem. */
  firstSolve: boolean;
  /** The schedule change, when this action reviewed the problem: its grade and next due date. */
  review: { grade: Grade; due: string } | null;
}

export async function getSubmission(
  db: KeoDb,
  owner: Owner,
  problemId: string,
  language: Language,
): Promise<Row | undefined> {
  return db.submissions.get([owner, problemId, language]);
}

/** The problem's rows in every language. */
export async function getSubmissions(db: KeoDb, owner: Owner, problemId: string): Promise<Row[]> {
  const rows = await Promise.all(LANGUAGES.map((l) => getSubmission(db, owner, problemId, l)));
  return rows.filter((r): r is Row => !!r);
}

function blank(owner: Owner, problemId: string, language: Language, code: string, iso: string): Row {
  return {
    owner,
    problem_id: problemId,
    language,
    code,
    status: null,
    solved_at: null,
    hints_used: 0,
    gave_up_at: null,
    updated_at: iso,
  };
}

const clip = (code: string) => code.slice(0, MAX_CODE_LENGTH);

/** Writes the row and queues it for sync. Call inside a transaction over progressScope(db). */
async function putSubmission(db: KeoDb, row: Row) {
  await db.submissions.put(row);
  const { owner, ...plain } = row;
  await markChanged(db, owner, 'submissions', [plain]);
}

/** Saves the editor's code. Leaves the last result alone. */
export async function saveCode(
  db: KeoDb,
  owner: Owner,
  problemId: string,
  language: Language,
  code: string,
  now = new Date(),
) {
  const iso = now.toISOString();
  const clipped = clip(code);
  await db.transaction('rw', progressScope(db), async () => {
    const row = await getSubmission(db, owner, problemId, language);
    if (row?.code === clipped) return;
    await putSubmission(db, {
      ...(row ?? blank(owner, problemId, language, clipped, iso)),
      code: clipped,
      updated_at: iso,
    });
  });
}

/** The stored status for a Submit outcome (the table has no separate output-limit status). */
export function statusOf(outcome: ProblemOutcome): SubmissionStatus {
  return outcome === 'output_limit' ? 'runtime_error' : outcome;
}

/** Reveals hint tiers up to `count` (never hides one already shown). Returns how many are now shown. */
export async function revealHints(
  db: KeoDb,
  owner: Owner,
  problemId: string,
  language: Language,
  code: string,
  count: number,
  now = new Date(),
): Promise<number> {
  const iso = now.toISOString();
  return db.transaction('rw', progressScope(db), async () => {
    const row =
      (await getSubmission(db, owner, problemId, language)) ?? blank(owner, problemId, language, clip(code), iso);
    const shown = Math.min(HINT_TIERS, Math.max(row.hints_used ?? 0, count));
    if (shown !== row.hints_used) await putSubmission(db, { ...row, hints_used: shown, updated_at: iso });
    return shown;
  });
}

/** Whether the editorial and reference solution are shown: after solving or giving up (in any language). */
export function solutionUnlocked(
  rows: Pick<Row, 'solved_at' | 'gave_up_at'> | readonly Pick<Row, 'solved_at' | 'gave_up_at'>[] | null | undefined,
): boolean {
  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  return list.some((r) => !!r.solved_at || !!r.gave_up_at);
}

type GiveUpFields = Pick<Row, 'status' | 'hints_used' | 'solved_at' | 'gave_up_at'>;

/**
 * Giving up is offered once the learner has submitted at least once or seen every hint, while the solution is
 * still locked. In a re-solve the earlier solve doesn't count: the solution stays hidden until the attempt ends.
 */
export function canGiveUp(row: GiveUpFields | null | undefined, resolving = false): boolean {
  if (!row || (!resolving && solutionUnlocked(row)) || (resolving && row.gave_up_at)) return false;
  return row.status !== null || (row.hints_used ?? 0) >= HINT_TIERS;
}

/** Due today or earlier, in the learner's time zone (as the review queue counts it). */
export function isDueToday(item: CardStateRow, now: Date, timeZone: string | null): boolean {
  return localDay(new Date(item.due), timeZone) <= localDay(now, timeZone);
}

/**
 * Reviews the problem's item with `grade`: creating it on the first solve or give-up, or, in a re-solve, when it
 * is due. Otherwise leaves the schedule alone and returns null. Call inside a transaction over card_states,
 * review_log and daily_stats.
 */
async function schedule(
  db: KeoDb,
  owner: Owner,
  problem: ProblemRef,
  grade: Grade,
  ctx: AttemptContext,
): Promise<{ grade: Grade; due: string; xp: number } | null> {
  const id = problemItemId(problem.lessonId);
  const item = await db.card_states.get([owner, id]);
  let xp = 0;
  if (item) {
    if (!ctx.resolving || !isDueToday(item, ctx.now, ctx.timeZone)) return null;
    xp = RESOLVE_XP;
  } else {
    const iso = ctx.now.toISOString();
    const created = cardToRow(id, problem.version, newCard(ctx.now), iso);
    await db.card_states.put({ ...created, owner });
    await markChanged(db, owner, 'card_states', [created]);
  }
  const r = await recordReview(db, owner, {
    cardId: id,
    grade,
    now: ctx.now,
    timeZone: ctx.timeZone,
    durationMs: null,
    scheduler: ctx.scheduler,
    xp,
  });
  return { grade, due: r.row.due, xp: r.xp };
}

/**
 * Records a Submit: the submitted code and its result. An accepted Submit also sets solved_at the first time
 * (with XP, unless the learner gave up first or is re-solving) and schedules the problem: see `schedule`.
 */
export async function recordSubmit(
  db: KeoDb,
  owner: Owner,
  problem: ProblemRef,
  code: string,
  outcome: ProblemOutcome,
  ctx: AttemptContext,
): Promise<AttemptResult> {
  const iso = ctx.now.toISOString();
  return db.transaction('rw', progressScope(db), async () => {
    const all = await getSubmissions(db, owner, problem.id);
    const row =
      all.find((r) => r.language === problem.language) ?? blank(owner, problem.id, problem.language, clip(code), iso);
    const accepted = outcome === 'accepted';
    // The first solve of the problem in any language; solving it again in another language earns no more XP.
    const firstSolve = accepted && !all.some((r) => r.solved_at);
    const gaveUp = all.some((r) => r.gave_up_at);
    const next: Row = {
      ...row,
      code: clip(code),
      status: statusOf(outcome),
      solved_at: row.solved_at ?? (accepted ? iso : null),
      updated_at: iso,
    };
    await putSubmission(db, next);
    if (!accepted) return { row: next, xp: 0, firstSolve, review: null };

    const hinted = (row.hints_used ?? 0) > 0;
    const solveXp = firstSolve && !gaveUp && !ctx.resolving ? (hinted ? SOLVE_XP_HINTED : SOLVE_XP) : 0;
    if (solveXp) await addToDailyStats(db, owner, localDay(ctx.now, ctx.timeZone), { xp: solveXp }, iso);
    const review = await schedule(db, owner, problem, hinted ? Rating.Hard : Rating.Good, ctx);
    return {
      row: next,
      xp: solveXp + (review?.xp ?? 0),
      firstSolve,
      review: review && { grade: review.grade, due: review.due },
    };
  });
}

/** Gives up: the solution unlocks and the problem is reviewed as Again (see `schedule`). Null when not allowed. */
export async function giveUp(
  db: KeoDb,
  owner: Owner,
  problem: ProblemRef,
  ctx: AttemptContext,
): Promise<AttemptResult | null> {
  const iso = ctx.now.toISOString();
  return db.transaction('rw', progressScope(db), async () => {
    const row = await getSubmission(db, owner, problem.id, problem.language);
    if (!row || !canGiveUp(row, ctx.resolving)) return null;
    const next = { ...row, gave_up_at: iso, updated_at: iso };
    await putSubmission(db, next);
    const review = await schedule(db, owner, problem, Rating.Again, ctx);
    return { row: next, xp: 0, firstSolve: false, review: review && { grade: review.grade, due: review.due } };
  });
}

/**
 * Starts a re-solve: the editor goes back to the starter code with no hints shown and no result yet. The earlier
 * code is replaced (the reference solution is still there once the attempt ends).
 */
export async function startResolve(
  db: KeoDb,
  owner: Owner,
  problemId: string,
  language: Language,
  starter: string,
  now = new Date(),
) {
  const iso = now.toISOString();
  await db.transaction('rw', progressScope(db), async () => {
    const row =
      (await getSubmission(db, owner, problemId, language)) ?? blank(owner, problemId, language, starter, iso);
    await putSubmission(db, { ...row, code: starter, status: null, hints_used: 0, gave_up_at: null, updated_at: iso });
  });
}

/** The problem's review item, if it has one. */
export async function getProblemItem(db: KeoDb, owner: Owner, lessonId: string) {
  return db.card_states.get([owner, problemItemId(lessonId)]);
}
