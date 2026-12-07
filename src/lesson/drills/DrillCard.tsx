import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
import { MarkdownNote } from '../../components/Markdown';
import { CodeBlock } from '../../components/Markdown/CodeBlock';
import type { Drill } from '../../content/schema';
import {
  correctAnswerText,
  emptyAnswer,
  gradeDrill,
  isAnswerReady,
  shuffleOrder,
  type DrillAnswer,
  type DrillOf,
  type GradeResult,
} from '../grading';
import styles from '../Lesson.module.css';
import { OrderLines } from './OrderLines';

const TYPE_LABEL: Record<Drill['type'], string> = {
  mcq: 'Multiple choice',
  'fill-blank': 'Fill in the blank',
  'order-lines': 'Put in order',
  'predict-output': 'Predict the output',
  'complexity-pick': 'Complexity',
};

export interface DrillCardProps {
  drill: Drill;
  /** Seeds the order-lines shuffle, so each showing of a drill starts differently. */
  seed: number;
  /** Called when the learner continues past the feedback. */
  onDone: (correct: boolean) => void;
  /** Shown under a wrong answer, e.g. "You'll see this one again at the end." */
  wrongNote?: string;
}

/** Plain text with `code` spans, for the fill-in-the-blank sentence around its inputs. */
function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(`[^`]+`)/)
        .map((part, i) =>
          part.startsWith('`') && part.endsWith('`') && part.length > 1 ? (
            <code key={i}>{part.slice(1, -1)}</code>
          ) : (
            <Fragment key={i}>{part}</Fragment>
          ),
        )}
    </>
  );
}

function Choices({
  drill,
  choice,
  onPick,
  checked,
}: {
  drill: DrillOf<'mcq'> | DrillOf<'complexity-pick'>;
  choice: number | null;
  onPick: (i: number) => void;
  checked: boolean;
}) {
  return (
    <div className={styles.choices} role="radiogroup" aria-label="Answer choices">
      {drill.choices.map((c, i) => {
        const mark = checked ? (i === drill.answer ? 'right' : i === choice ? 'wrong' : undefined) : undefined;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={choice === i}
            className={styles.choice}
            data-selected={choice === i}
            data-mark={mark}
            disabled={checked}
            onClick={() => onPick(i)}
          >
            <span className={styles.choiceKey} aria-hidden="true">
              {i + 1}
            </span>
            <MarkdownNote source={c} className={styles.inlineMd} />
          </button>
        );
      })}
    </div>
  );
}

function FillBlank({
  drill,
  blanks,
  onChange,
  marks,
}: {
  drill: DrillOf<'fill-blank'>;
  blanks: string[];
  onChange: (blanks: string[]) => void;
  marks?: boolean[];
}) {
  const parts = drill.text.split('___');
  return (
    <p className={styles.fillText}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          <InlineCode text={part} />
          {i < parts.length - 1 && (
            <input
              className={styles.blank}
              aria-label={`Blank ${i + 1}`}
              value={blanks[i] ?? ''}
              size={Math.max(6, (blanks[i] ?? '').length + 1)}
              readOnly={!!marks}
              data-mark={marks ? (marks[i] ? 'right' : 'wrong') : undefined}
              autoFocus={i === 0}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(e) => onChange(blanks.map((b, j) => (j === i ? e.target.value : b)))}
            />
          )}
        </Fragment>
      ))}
    </p>
  );
}

/** One drill: prompt, answer input, Check, then feedback with the explanation and Continue. */
export function DrillCard({ drill, seed, onDone, wrongNote }: DrillCardProps) {
  const [answer, setAnswer] = useState<DrillAnswer>(() =>
    emptyAnswer(drill, drill.type === 'order-lines' ? shuffleOrder(drill.lines, seed) : []),
  );
  const [result, setResult] = useState<GradeResult | null>(null);
  const ready = isAnswerReady(answer);
  const continueRef = useRef<HTMLButtonElement>(null);

  // Once graded, move focus to Continue (so Enter or Space goes on) and bring the feedback into view.
  useEffect(() => {
    if (!result) return;
    continueRef.current?.focus({ preventScroll: true });
    continueRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [result]);

  const check = () => {
    if (!ready || result) return;
    setResult(gradeDrill(drill, answer));
  };
  const proceed = () => result && onDone(result.correct);

  // Enter checks, then continues; 1–9 pick a choice. Kept in a ref so the listener is added once.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const typing = target.closest('input, textarea, [contenteditable]');
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      // A focused button or link handles its own Enter; a picked choice doesn't, so Enter checks it.
      if (target.closest('button:not([role="radio"]), a')) return;
      if (!result && target.closest('textarea') && !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (result) proceed();
      else check();
      return;
    }
    if (!typing && !result && (answer.type === 'mcq' || answer.type === 'complexity-pick') && /^[1-9]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if ('choices' in drill && i < drill.choices.length) setAnswer({ ...answer, choice: i });
    }
  };
  useEffect(() => {
    keys.current = onKeyDown;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  let input: ReactNode;
  switch (drill.type) {
    case 'mcq':
    case 'complexity-pick': {
      const a = answer as Extract<DrillAnswer, { type: 'mcq' | 'complexity-pick' }>;
      input = (
        <>
          {drill.type === 'complexity-pick' && drill.code && <CodeBlock code={drill.code} lang={drill.language} />}
          <Choices drill={drill} choice={a.choice} checked={!!result} onPick={(i) => setAnswer({ ...a, choice: i })} />
        </>
      );
      break;
    }
    case 'fill-blank': {
      const a = answer as Extract<DrillAnswer, { type: 'fill-blank' }>;
      input = (
        <FillBlank
          drill={drill}
          blanks={a.blanks}
          marks={result?.blanks}
          onChange={(b) => setAnswer({ ...a, blanks: b })}
        />
      );
      break;
    }
    case 'order-lines': {
      const a = answer as Extract<DrillAnswer, { type: 'order-lines' }>;
      input = (
        <OrderLines
          lines={drill.lines}
          order={a.order}
          disabled={!!result}
          marks={result?.lines}
          onChange={(order) => setAnswer({ ...a, order })}
        />
      );
      break;
    }
    case 'predict-output': {
      const a = answer as Extract<DrillAnswer, { type: 'predict-output' }>;
      input = (
        <>
          <CodeBlock code={drill.code} lang={drill.language} />
          <label className={styles.outputLabel}>
            Output
            <textarea
              className={styles.output}
              value={a.text}
              rows={Math.max(2, a.text.split('\n').length)}
              readOnly={!!result}
              data-mark={result ? (result.correct ? 'right' : 'wrong') : undefined}
              spellCheck={false}
              autoFocus
              placeholder="What does the program print?"
              onChange={(e) => setAnswer({ ...a, text: e.target.value })}
            />
          </label>
          <p className={styles.hint}>Ctrl+Enter to check.</p>
        </>
      );
      break;
    }
  }

  const showAnswer = result && !result.correct && drill.type !== 'mcq' && drill.type !== 'complexity-pick';

  return (
    <section
      className={styles.drill}
      aria-label={TYPE_LABEL[drill.type]}
      data-drill-type={drill.type}
      data-drill-id={drill.id}
    >
      <div className={styles.drillType}>
        {TYPE_LABEL[drill.type]}
        {drill.type === 'complexity-pick' && ` · ${drill.measure}`}
      </div>
      <MarkdownNote source={drill.prompt} className={styles.prompt} />
      {input}

      {result && (
        <div className={styles.feedback} data-correct={result.correct} role="status">
          <div className={styles.feedbackTitle}>
            <Icon name={result.correct ? 'check' : 'x'} size={16} />
            {result.correct ? 'Correct' : 'Not quite'}
          </div>
          {showAnswer &&
            (drill.type === 'fill-blank' ? (
              <p className={styles.answerLine}>
                Answer: <strong>{correctAnswerText(drill)}</strong>
              </p>
            ) : (
              <div className={styles.answerBlock}>
                <span>Answer:</span>
                <pre>
                  <code>{correctAnswerText(drill)}</code>
                </pre>
              </div>
            ))}
          <MarkdownNote source={drill.explanation} className={styles.explanation} />
          {!result.correct && wrongNote && <p className={styles.hint}>{wrongNote}</p>}
        </div>
      )}

      <div className={styles.actions}>
        {result ? (
          <Button ref={continueRef} variant="primary" onClick={proceed} data-testid="drill-continue">
            Continue
          </Button>
        ) : (
          <Button variant="primary" onClick={check} disabled={!ready} data-testid="drill-check">
            Check
          </Button>
        )}
      </div>
    </section>
  );
}
