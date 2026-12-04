import { useEffect, useMemo, useState } from 'react';
import { localDb, type KeoDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import type { CardStateRow, Owner, ReviewLogRow } from '../db/types';
import { localDay } from '../progress/day';
import { useTimeZone } from '../progress/hooks';
import { useLiveQuery } from '../progress/useLiveQuery';
import { countToday, dueCount, lessonIdOf, planReviews } from './queue';
import { useReviewSettings } from './useReviewSettings';

/** The current time, updated every `everyMs`. */
export function useNow(everyMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

/** Sorts after any ISO timestamp, as the open upper end of a key range. */
const MAX_KEY = String.fromCharCode(0xffff);

/** Review log rows from the last two days: enough to count "today" in any time zone. */
export async function recentLogs(db: KeoDb, owner: Owner, now: Date): Promise<ReviewLogRow[]> {
  const since = new Date(now.getTime() - 48 * 3_600_000).toISOString();
  return db.review_log.where('[owner+review]').between([owner, since], [owner, MAX_KEY]).toArray();
}

export async function allCardStates(db: KeoDb, owner: Owner): Promise<CardStateRow[]> {
  return db.card_states.where('owner').equals(owner).toArray();
}

export interface DueSummary {
  /** Cards left to review today, within the daily limits. */
  dueToday: number;
  /** The same, per lesson id (for the sidebar). */
  byLesson: ReadonlyMap<string, number>;
}

const NONE: DueSummary = { dueToday: 0, byLesson: new Map() };

/** What is due today for the current owner, live. */
export function useDueSummary(): DueSummary {
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  const [limits] = useReviewSettings();
  const now = useNow();
  const day = localDay(now, timeZone);
  const data = useLiveQuery(
    async () => {
      const at = new Date();
      const [rows, logs] = await Promise.all([allCardStates(localDb(), owner), recentLogs(localDb(), owner, at)]);
      return { rows, logs };
    },
    // The day is a dependency so the log window moves on at midnight.
    [owner, day],
    null,
  );
  return useMemo(() => {
    if (!data) return NONE;
    const plan = planReviews(data.rows, { now, timeZone, limits, today: countToday(data.logs, now, timeZone) });
    const byLesson = new Map<string, number>();
    for (const r of [...plan.learning, ...plan.reviews, ...plan.news]) {
      const id = lessonIdOf(r.card_id);
      byLesson.set(id, (byLesson.get(id) ?? 0) + 1);
    }
    return { dueToday: dueCount(plan), byLesson };
  }, [data, now, timeZone, limits]);
}
