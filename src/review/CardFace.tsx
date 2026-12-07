import { useState } from 'react';
import { CodeEditor } from '../components/CodeEditor';
import { Icon } from '../components/Icon/Icon';
import { MarkdownNote } from '../components/Markdown';
import { CodeBlock } from '../components/Markdown/CodeBlock';
import type { Card } from '../content/schema';
import { complexityMatches, sameCode } from './complexity';
import styles from './Review.module.css';

type CardOf<T extends Card['type']> = Extract<Card, { type: T }>;

export interface CardFaceProps {
  card: Card;
  revealed: boolean;
  /** Called by answer fields (Enter, Ctrl+Enter) to show the answer. */
  onReveal: () => void;
  /** Show the card and its answer without answer fields (card browser). */
  preview?: boolean;
}

/** The question and, once revealed, the answer. Code and complexity cards take a typed answer first. */
export function CardFace({ card, revealed, onReveal, preview }: CardFaceProps) {
  if (preview && card.type === 'code-recall')
    return (
      <>
        <MarkdownNote source={card.front} className={styles.front} />
        <CodeBlock code={card.back.replace(/\s+$/, '')} lang={card.language} />
      </>
    );
  if (preview && card.type === 'complexity-recall')
    return (
      <>
        <MarkdownNote source={card.front} className={styles.front} />
        {card.code && <CodeBlock code={card.code.replace(/\s+$/, '')} lang={card.language} />}
        <MarkdownNote
          source={[`Time: ${card.time}`, `Space: ${card.space}`, card.explanation ?? ''].join('\n\n')}
          className={styles.back}
        />
      </>
    );
  switch (card.type) {
    case 'basic':
      return (
        <>
          <MarkdownNote source={card.front} className={styles.front} />
          {revealed && <MarkdownNote source={card.back} className={styles.back} />}
        </>
      );
    case 'cloze':
      return (
        <>
          <MarkdownNote source={card.text} className={styles.front} cloze={revealed ? 'show' : 'hide'} />
          {revealed && card.extra && <MarkdownNote source={card.extra} className={styles.back} />}
        </>
      );
    case 'code-recall':
      return <CodeRecall card={card} revealed={revealed} onReveal={onReveal} />;
    case 'complexity-recall':
      return <ComplexityRecall card={card} revealed={revealed} onReveal={onReveal} />;
  }
}

function CodeRecall({ card, revealed, onReveal }: { card: CardOf<'code-recall'> } & Omit<CardFaceProps, 'card'>) {
  const [code, setCode] = useState('');
  return (
    <>
      <MarkdownNote source={card.front} className={styles.front} />
      {!revealed ? (
        <div className={styles.answerField}>
          <span className={styles.fieldLabel}>Write it from memory</span>
          <CodeEditor
            value={code}
            onChange={setCode}
            onSubmit={onReveal}
            autoFocus
            label="Your code"
            language={card.language}
          />
        </div>
      ) : (
        <div className={styles.back}>
          {sameCode(code, card.back) && (
            <p className={styles.match}>
              <Icon name="check" size={14} /> Matches the reference (ignoring spacing).
            </p>
          )}
          <div className={styles.compare}>
            <div>
              <span className={styles.fieldLabel}>Your answer</span>
              {code.trim() ? (
                <CodeBlock code={code.replace(/\s+$/, '')} lang={card.language} />
              ) : (
                <p className={styles.nothing}>Nothing typed.</p>
              )}
            </div>
            <div>
              <span className={styles.fieldLabel}>Reference</span>
              <CodeBlock code={card.back.replace(/\s+$/, '')} lang={card.language} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ComplexityRecall({
  card,
  revealed,
  onReveal,
}: { card: CardOf<'complexity-recall'> } & Omit<CardFaceProps, 'card'>) {
  const [answer, setAnswer] = useState({ time: '', space: '' });
  const fields = [
    { key: 'time', label: 'Time', expected: card.time },
    { key: 'space', label: 'Space', expected: card.space },
  ] as const;
  return (
    <>
      <MarkdownNote source={card.front} className={styles.front} />
      {card.code && <CodeBlock code={card.code.replace(/\s+$/, '')} lang={card.language} />}
      <div className={styles.complexity}>
        {fields.map(({ key, label, expected }, i) => {
          const right = complexityMatches(answer[key], expected);
          return (
            <label key={key} className={styles.complexityField}>
              <span className={styles.fieldLabel}>{label}</span>
              <input
                className={styles.input}
                value={answer[key]}
                placeholder="O(…)"
                readOnly={revealed}
                autoFocus={i === 0}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                data-mark={revealed ? (right ? 'right' : 'wrong') : undefined}
                onChange={(e) => setAnswer({ ...answer, [key]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !revealed) {
                    e.preventDefault();
                    onReveal();
                  }
                }}
              />
              {revealed && (
                <span className={styles.expected} data-mark={right ? 'right' : 'wrong'}>
                  <Icon name={right ? 'check' : 'x'} size={12} /> {expected}
                </span>
              )}
            </label>
          );
        })}
      </div>
      {revealed && card.explanation && <MarkdownNote source={card.explanation} className={styles.back} />}
    </>
  );
}
