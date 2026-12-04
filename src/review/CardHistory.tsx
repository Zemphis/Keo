import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { useLiveQuery } from '../progress/useLiveQuery';
import { rowToCard } from '../srs/cardRow';
import { useNow } from '../srs/hooks';
import { createScheduler, formatInterval, Rating, State } from '../srs/scheduler';
import { maturityOf } from '../srs/stats';
import styles from './Review.module.css';

const RATING: Record<number, string> = {
  [Rating.Again]: 'Again',
  [Rating.Hard]: 'Hard',
  [Rating.Good]: 'Good',
  [Rating.Easy]: 'Easy',
};
const STATE: Record<number, string> = {
  [State.New]: 'New',
  [State.Learning]: 'Learning',
  [State.Review]: 'Review',
  [State.Relearning]: 'Relearning',
};
const MATURITY = { new: 'New', learning: 'Learning', young: 'Young', mature: 'Mature' } as const;

const scheduler = createScheduler();
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** A card's current schedule and every review of it, newest first (live). */
export function CardHistory({ cardId }: { cardId: string }) {
  const owner = useDataOwner();
  const now = useNow();
  const data = useLiveQuery(
    async () => {
      const db = localDb();
      const [row, logs] = await Promise.all([
        db.card_states.get([owner, cardId]),
        db.review_log.where('[owner+card_id]').equals([owner, cardId]).toArray(),
      ]);
      return { row, logs: logs.sort((a, b) => (a.review < b.review ? 1 : -1)) };
    },
    [owner, cardId],
    null,
  );
  if (!data) return null;
  const { row, logs } = data;
  if (!row) return <p className={styles.nothing}>This card isn't in your reviews yet.</p>;

  const due = new Date(row.due);
  const recall = row.state === State.New ? null : scheduler.retrievability(rowToCard(row), now);
  const facts: [string, string][] = [
    ['Status', MATURITY[maturityOf(row)]],
    ['Due', due <= now ? 'Now' : `${dateTime.format(due)} (in ${formatInterval(now, due)})`],
    ['Reviews', String(row.reps)],
    ['Lapses', String(row.lapses)],
    ...(row.state === State.New
      ? []
      : ([
          ['Stability', `${row.stability.toFixed(1)} days`],
          ['Difficulty', `${row.difficulty.toFixed(1)} / 10`],
          ['Chance you recall it now', `${Math.round((recall ?? 0) * 100)}%`],
        ] as [string, string][])),
  ];

  return (
    <div className={styles.history} data-testid="card-history">
      <dl className={styles.facts}>
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {logs.length === 0 ? (
        <p className={styles.nothing}>Not reviewed yet.</p>
      ) : (
        <div className={styles.historyTable}>
          <table>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Rating</th>
                <th scope="col">Was</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{dateTime.format(new Date(l.review))}</td>
                  <td data-grade={RATING[l.rating]?.toLowerCase()}>{RATING[l.rating] ?? l.rating}</td>
                  <td>{STATE[l.state] ?? l.state}</td>
                  <td>{l.duration_ms === null ? '–' : `${Math.round(l.duration_ms / 1000)} s`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
