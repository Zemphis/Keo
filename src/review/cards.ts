import type { Card } from '../content/schema';

export const CARD_TYPE_LABEL: Record<Card['type'], string> = {
  basic: 'Basic',
  cloze: 'Cloze',
  'code-recall': 'Code recall',
  'complexity-recall': 'Complexity',
};

/** Plain-text prompt for lists (card browser, history): the front, or the cloze text with deletions hidden. */
export function cardPrompt(card: Card): string {
  const text = card.type === 'cloze' ? card.text.replace(/\{\{(.+?)\}\}/g, '[…]') : card.front;
  return text
    .replace(/`|\*\*|__/g, '')
    .replace(/^\s*(#+|>)\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when a key press belongs to a text field or editor rather than to the review shortcuts. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
}

/** The key that shows the answer for this card type (answer fields take Space as typing). */
export function revealKey(card: Card): string {
  return card.type === 'code-recall' ? 'Ctrl+Enter' : card.type === 'complexity-recall' ? 'Enter' : 'Space';
}
