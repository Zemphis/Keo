import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KeoDb } from '../db/localDb';
import { GUEST } from '../db/types';
import { Rating, State } from '../srs/scheduler';
import {
  canGiveUp,
  createProblemScheduler,
  getProblemItem,
  getSubmission,
  getSubmissions,
  giveUp,
  problemItemId,
  recordSubmit,
  RESOLVE_XP,
  revealHints,
  saveCode,
  SOLVE_XP,
  SOLVE_XP_HINTED,
  solutionUnlocked,
  startResolve,
  type AttemptContext,
} from './submission';

let db: KeoDb;
let n = 0;
beforeEach(async () => {
  db = new KeoDb(`submission-${++n}`);
  await db.open();
});
afterEach(async () => {
  await db.delete();
});

const problem = { id: 'count-above-limit', lessonId: 'count-above', version: 1, language: 'cpp' as const };
const TZ = 'Australia/Adelaide';
const at = (iso: string, resolving = false): AttemptContext => ({
  now: new Date(iso),
  timeZone: TZ,
  scheduler: createProblemScheduler(false),
  resolving,
});
const day0 = '2026-12-06T01:00:00Z';
const xpOn = async (day: string) => (await db.daily_stats.get([GUEST, day]))?.xp ?? 0;

describe('saving code and hints', () => {
  it('saves code without touching the result, and reveals hints up to three', async () => {
    await saveCode(db, GUEST, problem.id, 'cpp', 'int x;');
    expect(await getSubmission(db, GUEST, problem.id, 'cpp')).toMatchObject({
      code: 'int x;',
      status: null,
      hints_used: 0,
    });
    expect(await revealHints(db, GUEST, problem.id, 'cpp', '', 2)).toBe(2);
    expect(await revealHints(db, GUEST, problem.id, 'cpp', '', 1)).toBe(2); // never hides one
    expect(await revealHints(db, GUEST, problem.id, 'cpp', '', 9)).toBe(3);
    expect((await getSubmission(db, GUEST, problem.id, 'cpp'))?.code).toBe('int x;');
  });
});

describe('recordSubmit', () => {
  it('a wrong answer records the status only', async () => {
    const r = await recordSubmit(db, GUEST, problem, 'code', 'wrong_answer', at(day0));
    expect(r).toMatchObject({ xp: 0, firstSolve: false, review: null });
    expect(r.row).toMatchObject({ status: 'wrong_answer', solved_at: null });
    expect(await getProblemItem(db, GUEST, problem.lessonId)).toBeUndefined();
  });

  it('the first solve earns XP and schedules the problem a few days out', async () => {
    const r = await recordSubmit(db, GUEST, problem, 'code', 'accepted', at(day0));
    expect(r).toMatchObject({ xp: SOLVE_XP, firstSolve: true, review: { grade: Rating.Good } });
    expect(r.row.solved_at).toBe(day0.replace('Z', '.000Z'));
    expect(await xpOn('2026-12-06')).toBe(SOLVE_XP);

    const item = await getProblemItem(db, GUEST, problem.lessonId);
    expect(item).toMatchObject({ card_id: problemItemId('count-above'), state: State.Review, reps: 1 });
    // No minute-scale learning steps: a problem comes back days later, not minutes.
    expect(new Date(item!.due).getTime() - new Date(day0).getTime()).toBeGreaterThanOrEqual(86_400_000);
    expect(await db.review_log.where('[owner+card_id]').equals([GUEST, item!.card_id]).count()).toBe(1);

    // Solving it again is practice: no XP, no schedule change.
    const again = await recordSubmit(db, GUEST, problem, 'code', 'accepted', at('2026-12-06T02:00:00Z'));
    expect(again).toMatchObject({ xp: 0, firstSolve: false, review: null });
    expect(await xpOn('2026-12-06')).toBe(SOLVE_XP);
  });

  it('hints lower the XP and the grade', async () => {
    await revealHints(db, GUEST, problem.id, 'cpp', '', 1);
    const r = await recordSubmit(db, GUEST, problem, 'code', 'accepted', at(day0));
    expect(r).toMatchObject({ xp: SOLVE_XP_HINTED, review: { grade: Rating.Hard } });
  });

  it('stores an output-limit result as a runtime error', async () => {
    const r = await recordSubmit(db, GUEST, problem, 'code', 'output_limit', at(day0));
    expect(r.row.status).toBe('runtime_error');
  });
});

describe('giving up', () => {
  it('is offered after a Submit or all hints, and unlocks the solution', async () => {
    expect(canGiveUp(null)).toBe(false);
    await saveCode(db, GUEST, problem.id, 'cpp', 'x');
    expect(canGiveUp(await getSubmission(db, GUEST, problem.id, 'cpp'))).toBe(false);
    expect(await giveUp(db, GUEST, problem, at(day0))).toBeNull();

    await revealHints(db, GUEST, problem.id, 'cpp', '', 3);
    expect(canGiveUp(await getSubmission(db, GUEST, problem.id, 'cpp'))).toBe(true);
    const r = await giveUp(db, GUEST, problem, at(day0));
    expect(r).toMatchObject({ xp: 0, review: { grade: Rating.Again } });
    expect(solutionUnlocked(r!.row)).toBe(true);
    expect(canGiveUp(r!.row)).toBe(false);
  });

  it('brings the problem back the next day, and solving it afterwards earns no XP', async () => {
    await recordSubmit(db, GUEST, problem, 'code', 'wrong_answer', at(day0));
    await giveUp(db, GUEST, problem, at(day0));
    const item = await getProblemItem(db, GUEST, problem.lessonId);
    expect(new Date(item!.due).getTime() - new Date(day0).getTime()).toBe(86_400_000);

    const r = await recordSubmit(db, GUEST, problem, 'code', 'accepted', at('2026-12-06T03:00:00Z'));
    expect(r).toMatchObject({ xp: 0, firstSolve: true, review: null });
    expect(await xpOn('2026-12-06')).toBe(0);
  });
});

describe('re-solving a due problem', () => {
  const solveOn = async (iso: string) => recordSubmit(db, GUEST, problem, 'mine', 'accepted', at(iso));

  it('starts from the starter code, hides nothing it should not, and reviews on accept', async () => {
    await solveOn(day0);
    const due = (await getProblemItem(db, GUEST, problem.lessonId))!.due;

    await startResolve(db, GUEST, problem.id, 'cpp', 'starter');
    const row = await getSubmission(db, GUEST, problem.id, 'cpp');
    expect(row).toMatchObject({ code: 'starter', status: null, hints_used: 0, gave_up_at: null });
    expect(row?.solved_at).not.toBeNull();
    // The earlier solve doesn't make the solution "given up": giving up still needs a Submit or all hints.
    expect(canGiveUp(row, true)).toBe(false);

    const r = await recordSubmit(db, GUEST, problem, 'again', 'accepted', at(due, true));
    expect(r).toMatchObject({ xp: RESOLVE_XP, firstSolve: false, review: { grade: Rating.Good } });
    const item = await getProblemItem(db, GUEST, problem.lessonId);
    expect(item).toMatchObject({ reps: 2 });
    expect(item!.due > due).toBe(true);
  });

  it('does not change the schedule when the problem is not due', async () => {
    await solveOn(day0);
    await startResolve(db, GUEST, problem.id, 'cpp', 'starter');
    const r = await recordSubmit(db, GUEST, problem, 'again', 'accepted', at('2026-12-06T05:00:00Z', true));
    expect(r).toMatchObject({ xp: 0, review: null });
  });

  it('giving up on a due re-solve is Again', async () => {
    await solveOn(day0);
    const due = (await getProblemItem(db, GUEST, problem.lessonId))!.due;
    await startResolve(db, GUEST, problem.id, 'cpp', 'starter');
    await recordSubmit(db, GUEST, problem, 'oops', 'wrong_answer', at(due, true));
    const r = await giveUp(db, GUEST, problem, at(due, true));
    expect(r).toMatchObject({ review: { grade: Rating.Again } });
    expect(await getProblemItem(db, GUEST, problem.lessonId)).toMatchObject({ lapses: 1 });
  });
});

describe('languages', () => {
  const python = { ...problem, language: 'python' as const };

  it('keeps code and hints per language', async () => {
    await saveCode(db, GUEST, problem.id, 'cpp', 'int x;');
    await saveCode(db, GUEST, problem.id, 'python', 'x = 1');
    await revealHints(db, GUEST, problem.id, 'python', 'x = 1', 2);
    expect(await getSubmission(db, GUEST, problem.id, 'cpp')).toMatchObject({ code: 'int x;', hints_used: 0 });
    expect(await getSubmission(db, GUEST, problem.id, 'python')).toMatchObject({ code: 'x = 1', hints_used: 2 });
  });

  it('a solve in one language counts for the problem: no second XP, solution unlocked', async () => {
    const first = await recordSubmit(db, GUEST, problem, 'code', 'accepted', at(day0));
    expect(first).toMatchObject({ xp: SOLVE_XP, firstSolve: true });
    const again = await recordSubmit(db, GUEST, python, 'def f(): ...', 'accepted', at(day0));
    expect(again).toMatchObject({ xp: 0, firstSolve: false, review: null });
    expect(await xpOn('2026-12-06')).toBe(SOLVE_XP);
    const rows = await getSubmissions(db, GUEST, problem.id);
    expect(rows.map((r) => r.language).sort()).toEqual(['cpp', 'python']);
    expect(solutionUnlocked(rows)).toBe(true);
  });

  it('giving up in one language means no XP for solving in the other', async () => {
    await recordSubmit(db, GUEST, python, 'pass', 'wrong_answer', at(day0));
    await giveUp(db, GUEST, python, at(day0));
    const r = await recordSubmit(db, GUEST, problem, 'code', 'accepted', at(day0));
    expect(r.xp).toBe(0);
  });
});
