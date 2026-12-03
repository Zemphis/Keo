import { useEffect, useState } from 'react';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { card, day, lesson, review, submission } from '../db/testRows';
import { TABLE_NAMES, type TableName } from '../db/types';

/**
 * Dev-only view of IndexedDB: row counts per table for the current owner, and a button that adds
 * sample progress so the guest → account upload can be tried by hand (add as a guest, then sign in).
 */
export function LocalDataPanel() {
  const owner = useDataOwner();
  const [counts, setCounts] = useState<Record<TableName, number> | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    const db = localDb();
    void Promise.all(
      TABLE_NAMES.map(async (t) => [t, await db.table(t).where('owner').equals(owner).count()] as const),
    ).then((entries) => {
      if (!cancelled) setCounts(Object.fromEntries(entries) as Record<TableName, number>);
    });
    return () => {
      cancelled = true;
    };
  }, [owner, version]);

  const addSample = async () => {
    const db = localDb();
    const now = new Date().toISOString();
    const tag = Math.random().toString(36).slice(2, 7);
    const today = now.slice(0, 10);
    await db.transaction(
      'rw',
      TABLE_NAMES.map((t) => db.table(t)),
      async () => {
        await db.card_states.put({ ...card(`sample-${tag}`, now), owner });
        await db.lesson_progress.put({ ...lesson(`sample-${tag}`, now), owner });
        await db.submissions.put({ ...submission(`sample-${tag}`, now), owner });
        await db.review_log.put({ ...review(crypto.randomUUID(), `sample-${tag}`), owner });
        const existing = await db.daily_stats.get([owner, today]);
        await db.daily_stats.put({ ...day(today, (existing?.xp ?? 0) + 10, (existing?.reviews ?? 0) + 1, now), owner });
      },
    );
    refresh();
  };

  return (
    <section>
      <h2>Local data (IndexedDB)</h2>
      <p className="muted">
        Owner: <code>{owner}</code>
      </p>
      {counts && <p data-testid="local-counts">{TABLE_NAMES.map((t) => `${t}: ${counts[t]}`).join(' · ')}</p>}
      <button type="button" onClick={addSample}>
        Add sample progress
      </button>{' '}
      <button type="button" onClick={refresh}>
        Refresh
      </button>
    </section>
  );
}
