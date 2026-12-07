import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { RightPanel } from '../app/RightPanel';
import { Button } from '../components/Button/Button';
import { buttonClass } from '../components/Button/buttonClass';
import { PawPrint } from '../components/Cat/Cat';
import { Icon } from '../components/Icon/Icon';
import { Callout } from '../components/Callout/Callout';
import { MarkdownNote } from '../components/Markdown';
import type { ResolvedLesson } from '../content/resolve';
import type { Track, Unit } from '../data/types';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { useTimeZone } from '../progress/hooks';
import { completeLessons, getLessonProgress, saveLessonStep, type CompletionResult } from '../progress/lessonProgress';
import { useLiveQuery } from '../progress/useLiveQuery';
import { getSubmissions } from '../problem/submission';
import type { LessonProgressRow } from '../db/types';
import { hashString } from './grading';
import { nextLessonAfter } from './next';
import { DrillCard } from './drills/DrillCard';
import {
  answerCurrent,
  currentDrill,
  decodeStep,
  encodeStep,
  isFinished,
  isPerfect,
  lessonXp,
  solvedCount,
  startSession,
  type DrillSession,
} from './session';
import styles from './Lesson.module.css';

type View = 'learn' | 'drill' | 'done';

/** Headings of a Markdown note, for the outline panel. */
function outline(notes: string): string[] {
  return [...notes.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
}

function StepBar({
  view,
  hasProblem,
  solved,
  onLearn,
  onDrill,
  onCode,
}: {
  view: View;
  hasProblem: boolean;
  /** The lesson's problem has been solved. */
  solved: boolean;
  onLearn: () => void;
  onDrill: () => void;
  onCode: () => void;
}) {
  const steps = [
    { id: 'learn', label: 'Learn', onClick: onLearn },
    { id: 'drill', label: 'Drill', onClick: onDrill },
    ...(hasProblem ? [{ id: 'code', label: 'Code', onClick: onCode }] : []),
  ];
  const order = ['learn', 'drill', 'done'];
  return (
    <nav className={styles.stepBar} aria-label="Lesson steps">
      {steps.map((s, i) => {
        const state =
          s.id === 'code'
            ? solved
              ? 'done'
              : 'todo'
            : view === 'done' || order.indexOf(s.id) < order.indexOf(view)
              ? 'done'
              : s.id === view
                ? 'current'
                : 'todo';
        return (
          <button
            key={s.id}
            type="button"
            className={styles.step}
            data-state={state}
            data-testid={`step-${s.id}`}
            aria-current={state === 'current' ? 'step' : undefined}
            onClick={s.onClick}
          >
            <span className={styles.stepNum}>{state === 'done' ? <Icon name="check" size={12} /> : i + 1}</span>
            {s.label}
          </button>
        );
      })}
    </nav>
  );
}

function UnitPanel({ unit }: { unit: Unit }) {
  const done = unit.lessons.filter((l) => l.status === 'done').length;
  return (
    <div className={styles.panelSection}>
      <div className={styles.panelTitle}>{unit.title}</div>
      <p className={styles.panelText}>
        {done} of {unit.lessons.length} lessons done
      </p>
      {done < unit.lessons.length && (
        <Link to={`/unit/${unit.id}/test-out`} className={buttonClass('secondary', 'sm')} data-testid="test-out-link">
          Already know this? Test out
        </Link>
      )}
    </div>
  );
}

const LOADING = Symbol('loading');

type Props = { lesson: ResolvedLesson; tracks: Track[]; unit: Unit };

/** Learn → Drill for one lesson, then Code (the problem workspace, its own route) for coding lessons. */
export function LessonPlayer(props: Props) {
  const owner = useDataOwner();
  const progress = useLiveQuery(
    () => getLessonProgress(localDb(), owner, props.lesson.id),
    [owner, props.lesson.id],
    LOADING,
  );
  // Wait for saved progress so the player can start where the learner left off.
  if (progress === LOADING) return null;
  return <Player {...props} progress={progress ?? null} />;
}

function Player({ lesson, tracks, unit, progress }: Props & { progress: LessonProgressRow | null }) {
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  const navigate = useNavigate();
  const db = localDb();
  const completed = progress?.status === 'completed';
  const problemId = lesson.problem?.id;
  const solved = useLiveQuery(
    async () => (problemId ? (await getSubmissions(db, owner, problemId)).some((r) => r.solved_at) : false),
    [db, owner, problemId],
    false,
  );
  const codePath = `/lesson/${lesson.id}/code`;

  // Resume saved drills unless the lesson is already done.
  const [resumed] = useState(() => {
    if (completed) return null;
    const saved = decodeStep(progress?.step, lesson.drills.length);
    return saved?.step === 'drill' ? saved.session : null;
  });
  const [view, setView] = useState<View>(resumed ? 'drill' : 'learn');
  const [session, setSession] = useState<DrillSession | null>(resumed);
  const [practice, setPractice] = useState(false);
  const [turn, setTurn] = useState(0);
  const [result, setResult] = useState<CompletionResult | null>(null);
  const top = useRef<HTMLDivElement>(null);

  // Opening a lesson for the first time marks it started.
  const started = !!progress;
  useEffect(() => {
    if (!started) void saveLessonStep(db, owner, lesson, 'learn');
  }, [started, db, owner, lesson]);

  const scrollTop = () => top.current?.scrollIntoView({ block: 'start' });

  const finish = async (s: DrillSession | null, isPractice: boolean) => {
    if (isPractice) {
      setResult({ firstTime: false, xp: 0, newCards: 0 });
    } else {
      const perfect = s ? isPerfect(s) : true;
      const [r] = await completeLessons(db, owner, [{ lesson, xp: lessonXp(perfect) }], { now: new Date(), timeZone });
      setResult(r);
    }
    setView('done');
    scrollTop();
  };

  const startDrills = () => {
    const isPractice = completed;
    setPractice(isPractice);
    setResult(null);
    if (lesson.drills.length === 0) {
      void finish(null, isPractice);
      return;
    }
    const s = session && !isPractice ? session : startSession(lesson.drills.length);
    setSession(s);
    setView('drill');
    if (!isPractice) void saveLessonStep(db, owner, lesson, encodeStep({ step: 'drill', session: s }));
    scrollTop();
  };

  const onDrillDone = (correct: boolean) => {
    if (!session) return;
    const next = answerCurrent(session, correct);
    setTurn((t) => t + 1);
    if (isFinished(next)) {
      setSession(null);
      void finish(next, practice);
      return;
    }
    setSession(next);
    if (!practice) void saveLessonStep(db, owner, lesson, encodeStep({ step: 'drill', session: next }));
  };

  const showLearn = () => {
    setView('learn');
    if (!completed && session) void saveLessonStep(db, owner, lesson, encodeStep({ step: 'drill', session }));
  };
  const showDrill = () => (session ? setView('drill') : startDrills());

  const next = nextLessonAfter(tracks, lesson.id);
  const headings = outline(lesson.notes);
  const index = session ? currentDrill(session) : undefined;
  const drill = index !== undefined ? lesson.drills[index] : undefined;

  return (
    <div ref={top} className={styles.player} data-testid="lesson-player" data-view={view}>
      <StepBar
        view={view}
        hasProblem={!!lesson.problem}
        solved={solved}
        onLearn={showLearn}
        onDrill={showDrill}
        onCode={() => navigate(codePath)}
      />

      {view === 'learn' && (
        <>
          {lesson.fallback && !lesson.language && (
            <Callout type="note" title="Not in Python yet">
              This lesson hasn't been written for Python yet, so it's shown in C++.
              {lesson.problem?.starter.python !== undefined && ' Its problem can already be solved in Python.'}
            </Callout>
          )}
          <MarkdownNote source={lesson.notes} />
          <div className={styles.learnFooter}>
            {completed && (
              <span className={styles.completedTag}>
                <Icon name="check" size={14} /> Completed
              </span>
            )}
            {!(completed && lesson.drills.length === 0) && (
              <Button variant="primary" onClick={startDrills} data-testid="start-drills">
                {lesson.drills.length === 0
                  ? 'Complete lesson'
                  : completed
                    ? 'Practice again'
                    : session
                      ? `Continue drills (${solvedCount(session)}/${session.total})`
                      : `Start drills (${lesson.drills.length})`}
              </Button>
            )}
          </div>
        </>
      )}

      {view === 'drill' && session && drill && (
        <>
          <div className={styles.drillHeader}>
            <div
              className={styles.progressBar}
              role="progressbar"
              aria-label="Drills answered"
              aria-valuemin={0}
              aria-valuemax={session.total}
              aria-valuenow={solvedCount(session)}
            >
              <span style={{ width: `${(solvedCount(session) / session.total) * 100}%` }} />
            </div>
            <span className={styles.progressText}>
              {solvedCount(session)}/{session.total}
            </span>
            {practice && <span className={styles.practiceTag}>Practice</span>}
          </div>
          <DrillCard
            key={turn}
            drill={drill}
            seed={hashString(drill.id) + turn}
            onDone={onDrillDone}
            wrongNote="You'll see this one again at the end."
          />
        </>
      )}

      {view === 'done' && result && (
        <div className={styles.done} data-testid="lesson-done">
          <span className={styles.doneIcon}>
            <PawPrint size={32} stamped />
          </span>
          <h2>{practice ? 'Practice complete' : 'Lesson complete'}</h2>
          {result.firstTime ? (
            <ul className={styles.doneStats}>
              <li data-testid="xp-earned">+{result.xp} XP</li>
              {result.xp > lessonXp(false) && <li>All drills right first try</li>}
              {result.newCards > 0 && (
                <li>
                  {result.newCards} {result.newCards === 1 ? 'card' : 'cards'} added to your reviews
                </li>
              )}
            </ul>
          ) : (
            <p className={styles.panelText}>Practice runs don't award XP or change your reviews.</p>
          )}
          {lesson.problem && !solved && (
            <p className={styles.codeNote}>
              <Icon name="code" size={14} /> One more step: solve “{lesson.problem.title}” in C++.
            </p>
          )}
          <div className={styles.actions}>
            <Button onClick={() => setView('learn')}>Back to notes</Button>
            {lesson.problem && !solved ? (
              <Link to={codePath} className={buttonClass('primary')} data-testid="start-code">
                Next: Code
              </Link>
            ) : (
              next && (
                <Link to={`/lesson/${next.id}`} className={buttonClass('primary')} data-testid="next-lesson">
                  Next: {next.title}
                </Link>
              )
            )}
          </div>
        </div>
      )}

      <RightPanel>
        {view === 'learn' && (
          <div className={styles.panelSection}>
            <div className={styles.panelTitle}>Outline</div>
            {headings.length ? (
              <ul className={styles.outline}>
                {headings.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            ) : (
              <p className={styles.panelText}>No sections.</p>
            )}
          </div>
        )}
        <UnitPanel unit={unit} />
      </RightPanel>
    </div>
  );
}
