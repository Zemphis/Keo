// Converts between ts-fsrs cards and card_states rows (src/db/types.ts).
import type { CardStateRow } from '../db/types';
import type { Card } from './scheduler';

export function cardToRow(cardId: string, cardVersion: number, card: Card, updatedAt: string): CardStateRow {
  return {
    card_id: cardId,
    card_version: cardVersion,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
    updated_at: updatedAt,
  };
}

export function rowToCard(row: CardStateRow): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}
