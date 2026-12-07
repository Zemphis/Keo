// A lesson as the learner sees it in their language. Lessons are written in C++ and may carry a Python variant
// whose drills and cards replace the base ones by id (so a card keeps one schedule in both languages); anything the
// variant leaves out is shown as written. Lessons about one language (C++/Python Foundations) are always shown in
// it.
import type { Language } from './language';
import type { BuiltLesson, BuiltProblem } from './schema';

export interface ResolvedLesson extends BuiltLesson {
  /** The language the notes, drills and cards are shown in. */
  shown: Language;
  /** The learner asked for another language that this lesson doesn't have yet. */
  fallback: boolean;
}

function overrideById<T extends { id: string }>(base: T[], overrides: T[] | undefined): T[] {
  if (!overrides?.length) return base;
  const byId = new Map(overrides.map((o) => [o.id, o]));
  return base.map((item) => byId.get(item.id) ?? item);
}

export function resolveLesson(lesson: BuiltLesson, language: Language): ResolvedLesson {
  if (lesson.language) return { ...lesson, shown: lesson.language, fallback: lesson.language !== language };
  if (language === 'cpp') return { ...lesson, shown: 'cpp', fallback: false };
  const v = lesson.variants?.python;
  if (!v?.notes) return { ...lesson, shown: 'cpp', fallback: true };
  return {
    ...lesson,
    title: v.title ?? lesson.title,
    notes: v.notes,
    drills: overrideById(lesson.drills, v.drills),
    cards: overrideById(lesson.cards, v.cards),
    shown: 'python',
    fallback: false,
  };
}

/** Languages a problem can be solved in, in a stable order. */
export function problemLanguages(problem: BuiltProblem): Language[] {
  return (['cpp', 'python'] as const).filter(
    (l) => problem.starter[l] !== undefined && problem.solution[l] !== undefined,
  );
}

/** The language a problem opens in: the learner's, if the problem has it. */
export function problemLanguage(problem: BuiltProblem, preferred: Language): Language {
  const langs = problemLanguages(problem);
  return langs.includes(preferred) ? preferred : langs[0];
}

/** The problem's text as shown in a language (Python may reword the statement, editorial and hints). */
export function problemText(problem: BuiltProblem, language: Language) {
  const py = language === 'python' ? problem.python : undefined;
  return {
    statement: py?.statement ?? problem.statement,
    editorial: py?.editorial ?? problem.editorial,
    hints: py?.hints ?? problem.hints,
  };
}
