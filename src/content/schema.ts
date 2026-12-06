// Content schema: what authors (and the generator) write under content/, and what the build emits to
// public/content/. The app only imports the *types* from here, so zod stays out of the bundle.
// Relative imports carry .ts so Node can run the content scripts with type stripping.
import { z } from 'zod';
import { parseCppType } from './cppTypes.ts';

/** Version of the built JSON format. Bump when the output shape changes incompatibly. */
export const CONTENT_SCHEMA_VERSION = 1;

/** Track, unit, lesson and problem ids: lowercase kebab-case, globally unique, never renamed once shipped. */
export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be lowercase kebab-case (a-z, 0-9, single dashes)')
  .max(60);

/** Card and drill ids: `<lesson-id>:<slug>`, e.g. `hash-maps:avg-lookup`. */
export const ChildId = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must look like <lesson-id>:<slug>')
  .max(120);

const Version = z.number().int().min(1).default(1);
const Markdown = z.string().trim().min(1);

// ---------------------------------------------------------------------------------------------------------------
// Syllabus (content/syllabus.yaml): the hand-written outline. It decides order, titles and what the generator
// writes. Lessons only appear in the app once an approved lesson folder exists for them.

export const LessonKind = z.enum(['concept', 'coding', 'theory']);
export type LessonKind = z.infer<typeof LessonKind>;

export const SyllabusLesson = z.strictObject({
  id: Slug,
  title: z.string().min(1),
  /** concept: notes + drills + cards; coding: also a C++ problem; theory: no code to run (system design). */
  kind: LessonKind,
  /** What the lesson must cover. Fed to the generator. */
  brief: z.string().min(1),
  prerequisites: z.array(Slug).default([]),
  /** Coding lessons only: the problem's required difficulty. The build checks problem.yaml matches. */
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  /** Coding lessons only: tags the problem must carry (e.g. its interview pattern). */
  tags: z.array(Slug).optional(),
});

export const SyllabusUnit = z.strictObject({
  id: Slug,
  title: z.string().min(1),
  lessons: z.array(SyllabusLesson).min(1),
});

export const SyllabusTrack = z.strictObject({
  id: Slug,
  title: z.string().min(1),
  description: z.string().default(''),
  units: z.array(SyllabusUnit).min(1),
});

export const Syllabus = z.strictObject({ tracks: z.array(SyllabusTrack).min(1) });
export type Syllabus = z.infer<typeof Syllabus>;
export type SyllabusLesson = z.infer<typeof SyllabusLesson>;

// ---------------------------------------------------------------------------------------------------------------
// Lesson folder: content/<track>/<unit>/<lesson>/

/** Frontmatter of notes.md. */
export const NotesFrontmatter = z.strictObject({ id: Slug, version: Version });

const DrillBase = { id: ChildId, version: Version, prompt: Markdown, explanation: Markdown };

export const Drill = z.discriminatedUnion('type', [
  z.strictObject({
    ...DrillBase,
    type: z.literal('mcq'),
    choices: z.array(z.string().min(1)).min(2).max(6),
    /** Index into choices. */
    answer: z.number().int().min(0),
  }),
  z.strictObject({
    ...DrillBase,
    type: z.literal('fill-blank'),
    /** Text with one `___` per blank. */
    text: z.string().min(1),
    /** Accepted answers for each blank, in order. Compared case-insensitively, ignoring surrounding spaces. */
    blanks: z.array(z.array(z.string().min(1)).min(1)).min(1),
  }),
  z.strictObject({
    ...DrillBase,
    type: z.literal('order-lines'),
    /** Lines in the correct order; the player shuffles them. */
    lines: z.array(z.string().min(1)).min(3).max(12),
    language: z.enum(['cpp', 'text']).default('cpp'),
  }),
  z.strictObject({
    ...DrillBase,
    type: z.literal('predict-output'),
    /** A complete C++ program. `npm run check:content` compiles and runs it to verify `answer`. */
    code: z.string().min(1),
    /** Exact expected stdout (a trailing newline is ignored). */
    answer: z.string(),
  }),
  z.strictObject({
    ...DrillBase,
    type: z.literal('complexity-pick'),
    code: z.string().min(1).optional(),
    measure: z.enum(['time', 'space']),
    choices: z.array(z.string().min(1)).min(2).max(6),
    answer: z.number().int().min(0),
  }),
]);
export type Drill = z.infer<typeof Drill>;

const CardBase = { id: ChildId, version: Version };

export const Card = z.discriminatedUnion('type', [
  z.strictObject({ ...CardBase, type: z.literal('basic'), front: Markdown, back: Markdown }),
  z.strictObject({
    ...CardBase,
    type: z.literal('cloze'),
    /** Markdown with one or more `{{hidden text}}` deletions, all revealed together. */
    text: z
      .string()
      .regex(/\{\{.+?\}\}/, 'needs at least one {{deletion}}')
      .refine(
        (t) =>
          [...t.matchAll(/\{\{(.+?)\}\}/g)].every(
            (m) => !m[1].includes('`') && (t.slice(0, m.index).match(/`/g) ?? []).length % 2 === 0,
          ),
        'a {{deletion}} cannot contain or sit inside `code`',
      ),
    extra: z.string().optional(),
  }),
  z.strictObject({
    ...CardBase,
    type: z.literal('code-recall'),
    front: Markdown,
    language: z.literal('cpp').default('cpp'),
    /** Reference snippet the user compares their recall against. */
    back: z.string().min(1),
  }),
  z.strictObject({
    ...CardBase,
    type: z.literal('complexity-recall'),
    front: Markdown,
    code: z.string().optional(),
    time: z.string().min(1),
    space: z.string().min(1),
    explanation: z.string().optional(),
  }),
]);
export type Card = z.infer<typeof Card>;

// ---------------------------------------------------------------------------------------------------------------
// Problem: content/<track>/<unit>/<lesson>/problem/

const CppTypeText = z.string().superRefine((s, ctx) => {
  try {
    parseCppType(s);
  } catch (e) {
    ctx.addIssue({ code: 'custom', message: (e as Error).message });
  }
});

const Identifier = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/, 'must be a C++ identifier');

export const Signature = z.strictObject({
  function: Identifier,
  /** A supported type, or `void` for in-place problems (then set compare.output). */
  returns: z.union([z.literal('void'), CppTypeText]),
  params: z.array(z.strictObject({ name: Identifier, type: CppTypeText })).min(1),
});
export type Signature = z.infer<typeof Signature>;

export const Compare = z.strictObject({
  /** exact: values must match (doubles within 1e-6). unordered: the top-level list may be in any order. */
  mode: z.enum(['exact', 'unordered']).default('exact'),
  /** For `returns: void`: the parameter (passed by reference) whose final value is checked. */
  output: Identifier.optional(),
});

export const ProblemMeta = z.strictObject({
  id: Slug,
  title: z.string().min(1),
  version: Version,
  difficulty: z.enum(['easy', 'medium', 'hard']),
  tags: z.array(Slug).default([]),
  signature: Signature,
  compare: Compare.default({ mode: 'exact' }),
  timeLimitMs: z.number().int().min(100).max(10_000).default(2000),
  /** Exactly three tiers: a nudge, the key idea, then a near-solution. */
  hints: z.array(Markdown).length(3),
  /** Where the problem idea came from. Must be original; LeetCode is inspiration for topics only. */
  origin: z.literal('original').default('original'),
});

export const ProblemTest = z.strictObject({
  name: z.string().optional(),
  args: z.array(z.unknown()),
  expected: z.unknown(),
  hidden: z.boolean().default(false),
  explanation: z.string().optional(),
});
export type ProblemTest = z.infer<typeof ProblemTest>;

export const ProblemTests = z.array(ProblemTest).min(1);

// ---------------------------------------------------------------------------------------------------------------
// Built output (public/content/). Types only: the build constructs these from validated sources.

export interface BuiltProblem extends Omit<z.infer<typeof ProblemMeta>, 'origin'> {
  statement: string;
  editorial: string;
  starter: { cpp: string };
  solution: { cpp: string };
  tests: ProblemTest[];
}

export interface BuiltLesson {
  schemaVersion: number;
  id: string;
  title: string;
  kind: LessonKind;
  version: number;
  trackId: string;
  unitId: string;
  notes: string;
  drills: Drill[];
  cards: Card[];
  problem?: BuiltProblem;
}

export interface LessonIndexEntry {
  id: string;
  title: string;
  kind: LessonKind;
  hasProblem: boolean;
  drillCount: number;
  cardCount: number;
}

export interface CurriculumIndex {
  schemaVersion: number;
  tracks: {
    id: string;
    title: string;
    description: string;
    units: { id: string; title: string; lessons: LessonIndexEntry[] }[];
  }[];
}
