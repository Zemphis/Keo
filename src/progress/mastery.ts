import type { CurriculumIndex } from '../content/schema';
import type { CardStateRow, LessonProgressRow } from '../db/types';
import { isProblemItem } from '../problem/submission';
import { lessonIdOf } from '../srs/queue';

/** A card counts as mature once FSRS schedules it 21 days or more ahead (Anki's definition). */
export const MATURE_DAYS = 21;
const REVIEW_STATE = 2;

export interface TrackMastery {
  id: string;
  title: string;
  lessons: { done: number; total: number };
  /** Cards in the track's published lessons: how many are mature, and how many are in the review queue at all. */
  cards: { mature: number; started: number; total: number };
}

export const isMature = (r: Pick<CardStateRow, 'state' | 'scheduled_days'>) =>
  r.state === REVIEW_STATE && r.scheduled_days >= MATURE_DAYS;

/** Lessons completed and mature cards per track. Cards of lessons no longer in the curriculum are left out. */
export function trackMastery(
  index: CurriculumIndex,
  progress: ReadonlyMap<string, Pick<LessonProgressRow, 'status'>>,
  cards: readonly Pick<CardStateRow, 'card_id' | 'state' | 'scheduled_days'>[],
): TrackMastery[] {
  const byLesson = new Map<string, { mature: number; started: number }>();
  for (const c of cards) {
    if (isProblemItem(c.card_id)) continue;
    const id = lessonIdOf(c.card_id);
    const n = byLesson.get(id) ?? { mature: 0, started: 0 };
    n.started++;
    if (isMature(c)) n.mature++;
    byLesson.set(id, n);
  }
  return index.tracks.map((t) => {
    const out: TrackMastery = {
      id: t.id,
      title: t.title,
      lessons: { done: 0, total: 0 },
      cards: { mature: 0, started: 0, total: 0 },
    };
    for (const u of t.units)
      for (const l of u.lessons) {
        out.lessons.total++;
        if (progress.get(l.id)?.status === 'completed') out.lessons.done++;
        out.cards.total += l.cardCount;
        const n = byLesson.get(l.id);
        // A lesson's card count can shrink after an update; never report more than it has.
        if (n) {
          out.cards.started += Math.min(n.started, l.cardCount);
          out.cards.mature += Math.min(n.mature, l.cardCount);
        }
      }
    return out;
  });
}
