// Drill grading: pure functions, no React. Each drill type has its own answer shape.
import type { Drill } from '../content/schema';

export type DrillOf<T extends Drill['type']> = Extract<Drill, { type: T }>;

/** What the learner has entered so far, per drill type. */
export type DrillAnswer =
  | { type: 'mcq'; choice: number | null }
  | { type: 'complexity-pick'; choice: number | null }
  | { type: 'fill-blank'; blanks: string[] }
  /** Indices into the drill's lines, in the order the learner arranged them. */
  | { type: 'order-lines'; order: number[] }
  | { type: 'predict-output'; text: string };

/** Fill-in answers compare case-insensitively, ignoring surrounding spaces and runs of inner spaces. */
export function normalizeBlank(s: string): string {
  return s.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Program output compares line by line, ignoring trailing spaces on each line and trailing blank lines. */
export function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');
}

/** An empty answer for `drill`, before the learner has done anything. `order` is the starting order for order-lines. */
export function emptyAnswer(drill: Drill, order: number[] = []): DrillAnswer {
  switch (drill.type) {
    case 'mcq':
    case 'complexity-pick':
      return { type: drill.type, choice: null };
    case 'fill-blank':
      return { type: 'fill-blank', blanks: drill.blanks.map(() => '') };
    case 'order-lines':
      return { type: 'order-lines', order };
    case 'predict-output':
      return { type: 'predict-output', text: '' };
  }
}

/** True once the answer is complete enough to check (a choice picked, every blank filled, some output typed). */
export function isAnswerReady(answer: DrillAnswer): boolean {
  switch (answer.type) {
    case 'mcq':
    case 'complexity-pick':
      return answer.choice !== null;
    case 'fill-blank':
      return answer.blanks.every((b) => b.trim() !== '');
    case 'order-lines':
      return answer.order.length > 0;
    case 'predict-output':
      return answer.text.trim() !== '';
  }
}

export interface GradeResult {
  correct: boolean;
  /** For fill-blank: which blanks were right, to mark them individually. */
  blanks?: boolean[];
  /** For order-lines: which positions hold the right line. */
  lines?: boolean[];
}

export function gradeDrill(drill: Drill, answer: DrillAnswer): GradeResult {
  if (answer.type !== drill.type) throw new Error(`answer for ${answer.type} given to a ${drill.type} drill`);
  switch (drill.type) {
    case 'mcq':
    case 'complexity-pick': {
      const a = answer as Extract<DrillAnswer, { type: 'mcq' | 'complexity-pick' }>;
      return { correct: a.choice === drill.answer };
    }
    case 'fill-blank': {
      const a = answer as Extract<DrillAnswer, { type: 'fill-blank' }>;
      const blanks = drill.blanks.map((accepted, i) =>
        accepted.some((ok) => normalizeBlank(ok) === normalizeBlank(a.blanks[i] ?? '')),
      );
      return { correct: blanks.every(Boolean), blanks };
    }
    case 'order-lines': {
      // Compared by text, so identical lines (e.g. two "}") are interchangeable.
      const a = answer as Extract<DrillAnswer, { type: 'order-lines' }>;
      const lines = drill.lines.map((line, i) => drill.lines[a.order[i]] === line);
      return { correct: a.order.length === drill.lines.length && lines.every(Boolean), lines };
    }
    case 'predict-output': {
      const a = answer as Extract<DrillAnswer, { type: 'predict-output' }>;
      return { correct: normalizeOutput(a.text) === normalizeOutput(drill.answer) };
    }
  }
}

/** The right answer, written out for the feedback panel. */
export function correctAnswerText(drill: Drill): string {
  switch (drill.type) {
    case 'mcq':
    case 'complexity-pick':
      return drill.choices[drill.answer];
    case 'fill-blank':
      return drill.blanks.map((b) => b[0]).join(', ');
    case 'order-lines':
      return drill.lines.join('\n');
    case 'predict-output':
      return normalizeOutput(drill.answer);
  }
}

/** Small deterministic PRNG (mulberry32), so a given seed always shuffles the same way. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Fisher–Yates shuffle with the given random source. */
export function shuffle<T>(xs: readonly T[], random: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A starting order (indices into `lines`) that never reads as already solved, unless every line is the same.
 * Compared by text, since swapping two identical lines changes nothing on screen.
 */
export function shuffleOrder(lines: readonly string[], seed: number): number[] {
  const random = rng(seed);
  const ids = lines.map((_, i) => i);
  const solved = (order: number[]) => order.every((j, i) => lines[j] === lines[i]);
  for (let attempt = 0; attempt < 20; attempt++) {
    const out = shuffle(ids, random);
    if (!solved(out)) return out;
  }
  // Fall back to a rotation, which differs from the original whenever two lines differ.
  return [...ids.slice(1), 0];
}
