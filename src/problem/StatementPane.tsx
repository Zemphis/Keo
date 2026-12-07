import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/Button/Button';
import { Icon } from '../components/Icon/Icon';
import { MarkdownNote } from '../components/Markdown';
import { Modal, ModalClose } from '../components/Modal/Modal';
import type { Language } from '../content/language';
import { problemText } from '../content/resolve';
import type { BuiltLesson, BuiltProblem } from '../content/schema';
import type { SubmissionRow } from '../db/types';
import { canGiveUp, HINT_TIERS, solutionUnlocked } from './submission';
import styles from './Workspace.module.css';

export type LeftTab = 'description' | 'hints' | 'solution';

const TIER_LABEL = ['A nudge', 'The key idea', 'Nearly the solution'];

interface Props {
  lesson: BuiltLesson & { problem: BuiltProblem };
  /** This language's row: hints shown and the last result. */
  row: SubmissionRow | null;
  /** Every language's row: solving or giving up in any of them unlocks the solution. */
  rows: readonly SubmissionRow[];
  language: Language;
  tab: LeftTab;
  onTab: (tab: LeftTab) => void;
  onRevealHint: (count: number) => void;
  onGiveUp: () => void;
  /** Shown above the statement, e.g. the re-solve banner. */
  banner?: React.ReactNode;
  /** A re-solve from the review queue: the solution stays hidden until the attempt ends. */
  resolving: boolean;
  /** What solving is worth now, shown above the hints; null when nothing is left to earn. */
  xpNote: string | null;
}

export function StatementPane({
  lesson,
  row,
  rows,
  language,
  tab,
  onTab,
  onRevealHint,
  onGiveUp,
  banner,
  resolving,
  xpNote,
}: Props) {
  const problem = lesson.problem;
  const text = problemText(problem, language);
  const hints = Math.min(row?.hints_used ?? 0, HINT_TIERS);
  const unlocked = solutionUnlocked(rows) && !resolving;
  const [confirm, setConfirm] = useState(false);

  const tabs: [LeftTab, React.ReactNode][] = [
    ['description', 'Description'],
    [
      'hints',
      <>
        Hints <span className={styles.count}>{hints}/3</span>
      </>,
    ],
    ['solution', <>{!unlocked && <Icon name="lock" size={12} />} Solution</>],
  ];

  return (
    <section className={styles.left} aria-label="Problem">
      <header className={styles.problemHead}>
        <Link to={`/lesson/${lesson.id}`} className={styles.back}>
          <Icon name="chevronRight" size={14} className={styles.backIcon} /> {lesson.title}
        </Link>
        <h1 className={styles.problemTitle}>{problem.title}</h1>
        <div className={styles.meta}>
          <span className={styles.difficulty} data-difficulty={problem.difficulty}>
            {problem.difficulty}
          </span>
          {problem.tags.map((t) => (
            <span key={t} className={styles.tag}>
              {t}
            </span>
          ))}
          {rows.some((r) => r.solved_at) && (
            <span className={styles.solved} data-testid="solved-badge">
              <Icon name="check" size={12} /> Solved
            </span>
          )}
        </div>
      </header>
      <div className={styles.leftTabs} role="tablist" aria-label="Problem">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`left-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`left-panel-${id}`}
            className={styles.consoleTab}
            onClick={() => onTab(id)}
            data-testid={`tab-${id}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.leftBody} role="tabpanel" id={`left-panel-${tab}`} aria-labelledby={`left-tab-${tab}`}>
        {banner}
        {tab === 'description' && <MarkdownNote source={text.statement} />}

        {tab === 'hints' && (
          <div className={styles.hints} data-testid="hints">
            {xpNote && hints < HINT_TIERS && <p className={styles.muted}>{xpNote}</p>}
            <ol className={styles.hintList}>
              {text.hints.slice(0, hints).map((h, i) => (
                <li key={i} className={styles.hint} data-testid={`hint-${i + 1}`}>
                  <div className={styles.hintLabel}>
                    Hint {i + 1} · {TIER_LABEL[i]}
                  </div>
                  <MarkdownNote source={h} />
                </li>
              ))}
            </ol>
            {hints < HINT_TIERS ? (
              <Button onClick={() => onRevealHint(hints + 1)} data-testid="reveal-hint">
                Show hint {hints + 1}
                <span className={styles.muted}> · {TIER_LABEL[hints].toLowerCase()}</span>
              </Button>
            ) : (
              <p className={styles.muted}>That's every hint.</p>
            )}
          </div>
        )}

        {tab === 'solution' &&
          (unlocked ? (
            <div data-testid="solution">
              <MarkdownNote source={text.editorial} />
              <h2 className={styles.solutionTitle}>Reference solution</h2>
              <MarkdownNote source={'```' + language + '\n' + (problem.solution[language] ?? '').trimEnd() + '\n```'} />
            </div>
          ) : (
            <div className={styles.locked} data-testid="solution-locked">
              <Icon name="lock" size={28} />
              <p>The explanation and a reference solution unlock when you solve the problem, or if you give up.</p>
              {canGiveUp(row, resolving) ? (
                <Button variant="ghost" onClick={() => setConfirm(true)} data-testid="give-up">
                  Give up and show the solution
                </Button>
              ) : (
                <p className={styles.muted}>Submit at least once, or use all three hints, before giving up.</p>
              )}
            </div>
          ))}
      </div>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title="Show the solution?"
        description="Solving this problem afterwards earns no XP, and it comes back in your reviews soon so you can try it again from scratch."
        footer={
          <>
            <ModalClose asChild>
              <Button>Keep trying</Button>
            </ModalClose>
            <Button
              variant="primary"
              onClick={() => {
                setConfirm(false);
                onGiveUp();
              }}
              data-testid="confirm-give-up"
            >
              Show solution
            </Button>
          </>
        }
      />
    </section>
  );
}
