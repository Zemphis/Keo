import { Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon/Icon';
import { Modal } from '../components/Modal/Modal';
import { useLessonPlaces, useLessons, type LessonPlace } from '../content/client';
import type { BuiltLesson, Card } from '../content/schema';
import type { CardStateRow } from '../db/types';
import { localDay } from '../progress/day';
import { useTimeZone } from '../progress/hooks';
import { CardFace } from '../review/CardFace';
import { CardHistory } from '../review/CardHistory';
import { CARD_TYPE_LABEL, cardPrompt } from '../review/cards';
import { useNow } from '../srs/hooks';
import { lessonIdOf } from '../srs/queue';
import { formatInterval, State } from '../srs/scheduler';
import { maturityOf, type Maturity } from '../srs/stats';
import { useReviewData } from '../srs/useReviewData';
import styles from './Page.module.css';
import statStyles from './Stats.module.css';

type StatusFilter = 'all' | 'due' | Maturity;
const STATUS_LABEL: Record<StatusFilter, string> = {
  all: 'All cards',
  due: 'Due today',
  new: 'New',
  learning: 'Learning',
  young: 'Young',
  mature: 'Mature',
};
const MATURITY_LABEL: Record<Maturity, string> = { new: 'New', learning: 'Learning', young: 'Young', mature: 'Mature' };

interface Entry {
  row: CardStateRow;
  card: Card;
  lesson: BuiltLesson;
  place: LessonPlace;
  prompt: string;
}

/** Every card in the learner's reviews: search, filter, and open one for its answer and history. */
export default function Cards() {
  const data = useReviewData(0);
  const places = useLessonPlaces();
  const lessonIds = useMemo(
    () => (data ? [...new Set(data.rows.map((r) => lessonIdOf(r.card_id)))].filter((id) => places.has(id)).sort() : []),
    [data, places],
  );
  return (
    <div className={`${styles.page} ${styles.wide}`} data-testid="cards">
      <div className={statStyles.header}>
        <h1 className={styles.title}>Cards</h1>
        <Link to="/stats" className={statStyles.muted}>
          Stats
        </Link>
      </div>
      {!data ? null : data.rows.length === 0 ? (
        <div className={styles.empty}>
          <Icon name="cards" size={32} />
          <strong>No cards yet</strong>
          <span>Complete a lesson and its cards join your reviews.</span>
        </div>
      ) : (
        <Suspense fallback={null}>
          <CardTable rows={data.rows} lessonIds={lessonIds} places={places} />
        </Suspense>
      )}
    </div>
  );
}

function CardTable({
  rows,
  lessonIds,
  places,
}: {
  rows: CardStateRow[];
  lessonIds: string[];
  places: ReadonlyMap<string, LessonPlace>;
}) {
  const lessons = useLessons(lessonIds);
  const timeZone = useTimeZone();
  const now = useNow();
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [open, setOpen] = useState<Entry | null>(null);

  const entries = useMemo(() => {
    const cards = new Map<string, { card: Card; lesson: BuiltLesson }>();
    for (const lesson of lessons) for (const card of lesson.cards) cards.set(card.id, { card, lesson });
    const out: Entry[] = [];
    for (const row of rows) {
      const found = cards.get(row.card_id);
      if (!found) continue; // Content retired or not published.
      out.push({ row, ...found, place: places.get(found.lesson.id)!, prompt: cardPrompt(found.card) });
    }
    return out.sort((a, b) => (a.row.due < b.row.due ? -1 : a.row.due > b.row.due ? 1 : 0));
  }, [lessons, rows, places]);

  const tracks = useMemo(
    () => [...new Map(entries.map((e) => [e.place.trackId, e.place.trackTitle])).entries()],
    [entries],
  );
  const today = localDay(now, timeZone);
  const q = query.trim().toLowerCase();
  const shown = entries.filter(
    (e) =>
      (track === 'all' || e.place.trackId === track) &&
      (status === 'all' ||
        (status === 'due' ? localDay(new Date(e.row.due), timeZone) <= today : maturityOf(e.row) === status)) &&
      (!q || e.prompt.toLowerCase().includes(q) || e.lesson.title.toLowerCase().includes(q)),
  );

  const dueText = (row: CardStateRow) => {
    if (row.state === State.New) return 'New';
    const due = new Date(row.due);
    return due <= now ? 'Now' : localDay(due, timeZone) <= today ? 'Today' : `in ${formatInterval(now, due)}`;
  };

  return (
    <>
      <div className={statStyles.filters}>
        <input
          type="search"
          placeholder="Search cards"
          aria-label="Search cards"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Track" value={track} onChange={(e) => setTrack(e.target.value)}>
          <option value="all">All tracks</option>
          {tracks.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
          {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      <p className={statStyles.note}>
        {shown.length} of {entries.length} cards
      </p>
      <div className={statStyles.tableWrap}>
        <table className={`${statStyles.table} ${statStyles.cardTable}`} data-testid="card-table">
          <thead>
            <tr>
              <th scope="col">Card</th>
              <th scope="col">Type</th>
              <th scope="col">Lesson</th>
              <th scope="col">Status</th>
              <th scope="col">Due</th>
              <th scope="col">Reviews</th>
              <th scope="col">Lapses</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr
                key={e.row.card_id}
                className={statStyles.cardRow}
                onClick={() => setOpen(e)}
                data-card-id={e.card.id}
              >
                <th scope="row" className={statStyles.prompt}>
                  <button type="button" onClick={() => setOpen(e)} title={e.prompt}>
                    {e.prompt}
                  </button>
                </th>
                <td className={statStyles.muted}>{CARD_TYPE_LABEL[e.card.type]}</td>
                <td className={statStyles.muted}>{e.lesson.title}</td>
                <td>{MATURITY_LABEL[maturityOf(e.row)]}</td>
                <td>{dueText(e.row)}</td>
                <td>{e.row.reps}</td>
                <td>{e.row.lapses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open ? open.lesson.title : 'Card'}>
        {open && (
          <>
            <div className={statStyles.preview}>
              <CardFace card={open.card} revealed preview onReveal={() => {}} />
            </div>
            <CardHistory cardId={open.card.id} />
          </>
        )}
      </Modal>
    </>
  );
}
