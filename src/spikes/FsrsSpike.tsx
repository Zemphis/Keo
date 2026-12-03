import { useMemo, useState } from 'react';
import { createScheduler, formatInterval, GRADES, Rating, State, type Card, type Grade } from '../srs/scheduler';

const GRADE_LABEL: Record<Grade, string> = {
  [Rating.Again]: 'Again',
  [Rating.Hard]: 'Hard',
  [Rating.Good]: 'Good',
  [Rating.Easy]: 'Easy',
} as Record<Grade, string>;

const DECK = [
  { front: 'Time complexity of binary search?', back: 'O(log n)' },
  { front: 'Which structure gives O(1) average lookup by key?', back: 'Hash map (unordered_map)' },
  { front: 'BFS on an unweighted graph finds…', back: 'Shortest paths (fewest edges) from the source' },
];

/** Simulated clock so you can see weeks of reviews in seconds. */
export function FsrsSpike() {
  const scheduler = useMemo(() => createScheduler({ fuzz: false }), []);
  const [start] = useState(() => new Date());
  const [now, setNow] = useState(start);
  const [cards, setCards] = useState<Card[]>(() => DECK.map(() => scheduler.newCard(start)));
  const [revealed, setRevealed] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const dueIndex = cards.findIndex((c) => c.due.getTime() <= now.getTime());
  const nextDue = cards.reduce((min, c) => (c.due < min ? c.due : min), cards[0].due);
  const preview = dueIndex >= 0 ? scheduler.preview(cards[dueIndex], now) : null;

  function grade(g: Grade) {
    const { card } = scheduler.review(cards[dueIndex], g, now);
    setCards((cs) => cs.map((c, i) => (i === dueIndex ? card : c)));
    setLog((l) =>
      [
        `#${dueIndex + 1} ${GRADE_LABEL[g]} → due in ${formatInterval(now, card.due)} (${State[card.state]})`,
        ...l,
      ].slice(0, 10),
    );
    setRevealed(false);
  }

  return (
    <section>
      <h2>Spaced repetition (FSRS)</h2>
      <p className="muted">
        Simulated clock: {now.toLocaleString()}. Review the due card, or skip ahead to the next due time.
      </p>
      {dueIndex >= 0 ? (
        <div>
          <pre>{DECK[dueIndex].front}</pre>
          {revealed ? (
            <>
              <pre className="ok">{DECK[dueIndex].back}</pre>
              <div className="row">
                {GRADES.map((g) => (
                  <button key={g} onClick={() => grade(g)}>
                    {GRADE_LABEL[g]} <span className="muted">{formatInterval(now, preview![g])}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="row">
              <button className="primary" onClick={() => setRevealed(true)}>
                Show answer
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="row">
          <span>Nothing due. Next card due in {formatInterval(now, nextDue)}.</span>
          <button className="primary" onClick={() => setNow(new Date(nextDue))}>
            Skip ahead
          </button>
        </div>
      )}
      {log.length > 0 && <pre>{log.join('\n')}</pre>}
    </section>
  );
}
