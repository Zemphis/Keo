import { MarkdownNote } from '../components/Markdown';
import type { Card } from '../content/schema';
import styles from './Review.module.css';

export interface CardFaceProps {
  card: Card;
  revealed: boolean;
}

/** The question and, once revealed, the answer. */
export function CardFace({ card, revealed }: CardFaceProps) {
  if (card.type === 'cloze') {
    const shown = revealed ? card.text.replace(/\{\{(.+?)\}\}/g, '**$1**') : card.text.replace(/\{\{.+?\}\}/g, '[…]');
    return (
      <>
        <MarkdownNote source={shown} className={styles.front} />
        {revealed && card.extra && <MarkdownNote source={card.extra} className={styles.back} />}
      </>
    );
  }
  const back =
    card.type === 'basic'
      ? card.back
      : card.type === 'code-recall'
        ? '```cpp\n' + card.back.replace(/\n$/, '') + '\n```'
        : `Time: ${card.time}\n\nSpace: ${card.space}${card.explanation ? `\n\n${card.explanation}` : ''}`;
  return (
    <>
      <MarkdownNote source={card.front} className={styles.front} />
      {revealed && <MarkdownNote source={back} className={styles.back} />}
    </>
  );
}
