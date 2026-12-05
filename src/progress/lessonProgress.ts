// Lesson progress on this device: starting and resuming a lesson, and completing it (cards join the review queue
// as new cards, XP goes into today's daily_stats). Writes go to IndexedDB under the current owner; the Phase 7
// sync engine pushes signed-in users' rows to Supabase.
import type { Card } from '../content/schema';
import { progressScope, type KeoDb } from '../db/localDb';
import type { LocalRow, Owner } from '../db/types';
import { cardToRow } from '../srs/cardRow';
import { newCard } from '../srs/scheduler';
import { markChanged } from '../sync/outbox';
import { addToDailyStats } from './dailyStats';
import { localDay } from './day';

type ProgressRow = LocalRow<'lesson_progress'>;

/** What completion needs to know about a lesson. */
export interface LessonRef {
  id: string;
  version: number;
  cards: Pick<Card, 'id' | 'version'>[];
}

export interface Clock {
  now: Date;
  /** IANA zone for the calendar day; the browser's when null. */
  timeZone: string | null;
}

export async function getLessonProgress(db: KeoDb, owner: Owner, lessonId: string) {
  return db.lesson_progress.get([owner, lessonId]);
}

/** Saves where the learner is in a lesson. Marks it started if it wasn't; leaves a completed lesson alone. */
export async function saveLessonStep(
  db: KeoDb,
  owner: Owner,
  lesson: Pick<LessonRef, 'id' | 'version'>,
  step: string,
  now = new Date(),
): Promise<void> {
  await db.transaction('rw', progressScope(db), async () => {
    const row = await db.lesson_progress.get([owner, lesson.id]);
    if (row?.status === 'completed') return;
    if (row?.step === step) return;
    const next: ProgressRow = {
      owner,
      lesson_id: lesson.id,
      lesson_version: lesson.version,
      status: 'in_progress',
      step,
      xp: row?.xp ?? 0,
      completed_at: null,
      updated_at: now.toISOString(),
    };
    await db.lesson_progress.put(next);
    await markChanged(db, owner, 'lesson_progress', [next]);
  });
}

export interface CompletionResult {
  /** False when the lesson had already been completed (practice): nothing was written. */
  firstTime: boolean;
  xp: number;
  /** Cards newly added to the review queue. */
  newCards: number;
}

/**
 * Marks lessons completed in one transaction: each lesson's cards enter the review queue as new cards (cards
 * already scheduled keep their state) and its XP is added to today's stats. Lessons already completed are skipped.
 */
export async function completeLessons(
  db: KeoDb,
  owner: Owner,
  lessons: { lesson: LessonRef; xp: number }[],
  { now, timeZone }: Clock,
): Promise<CompletionResult[]> {
  const iso = now.toISOString();
  return db.transaction('rw', progressScope(db), async () => {
    const results: CompletionResult[] = [];
    let xpTotal = 0;
    let completed = 0;
    for (const { lesson, xp } of lessons) {
      const existing = await db.lesson_progress.get([owner, lesson.id]);
      if (existing?.status === 'completed') {
        results.push({ firstTime: false, xp: 0, newCards: 0 });
        continue;
      }
      const row: ProgressRow = {
        owner,
        lesson_id: lesson.id,
        lesson_version: lesson.version,
        status: 'completed',
        step: null,
        xp,
        completed_at: iso,
        updated_at: iso,
      };
      await db.lesson_progress.put(row);
      await markChanged(db, owner, 'lesson_progress', [row]);

      const keys = lesson.cards.map((c) => [owner, c.id] as [string, string]);
      const have = await db.card_states.bulkGet(keys);
      const fresh = lesson.cards
        .filter((_, i) => !have[i])
        .map((c) => ({ ...cardToRow(c.id, c.version, newCard(now), iso), owner }));
      await db.card_states.bulkPut(fresh);
      await markChanged(db, owner, 'card_states', fresh);

      results.push({ firstTime: true, xp, newCards: fresh.length });
      xpTotal += xp;
      completed++;
    }
    if (completed > 0)
      await addToDailyStats(db, owner, localDay(now, timeZone), { xp: xpTotal, lessons_completed: completed }, iso);
    return results;
  });
}
