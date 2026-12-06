// Builds the prompts for one lesson from the syllabus and the fixed templates in prompts/.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CheckResult } from '../../scripts/content/checkLesson.ts';
import type { Issue, LessonPlace } from '../../scripts/content/load.ts';
import type { Syllabus } from '../../src/content/schema.ts';

const PROMPTS = join(import.meta.dirname, 'prompts');
const read = (name: string) => readFileSync(join(PROMPTS, name), 'utf8').trim();

/** Same for every lesson, so it is cached across a generation run. */
export function systemPrompt(): string {
  return read('system.md');
}

export interface LessonContext {
  syllabus: Syllabus;
  place: LessonPlace;
  /** Lessons already published (approved), which notes may link to. */
  approved: ReadonlySet<string>;
}

export function lessonPrompt({ syllabus, place, approved }: LessonContext): string {
  const { track, unit, lesson } = place;
  const titles = new Map<string, string>();
  for (const t of syllabus.tracks) for (const u of t.units) for (const l of u.lessons) titles.set(l.id, l.title);

  const trackOutline = syllabus.tracks
    .find((t) => t.id === track.id)!
    .units.map(
      (u) =>
        `- ${u.title}: ${u.lessons.map((l) => (l.id === lesson.id ? `**${l.title}** (this lesson)` : l.title)).join(', ')}`,
    )
    .join('\n');
  const prereqs = lesson.prerequisites.length
    ? lesson.prerequisites.map((p) => `- ${titles.get(p) ?? p} (\`${p}\`)`).join('\n')
    : '- none';
  const linkable = [...approved].filter((id) => id !== lesson.id).sort();
  const problemSpec = [
    lesson.difficulty && `Problem difficulty (required): ${lesson.difficulty}`,
    lesson.tags?.length && `Problem tags (must include): ${lesson.tags.join(', ')}`,
  ].filter(Boolean);

  return `Write the lesson below.

Track: ${track.title}${track.description ? ` (${track.description})` : ''}
Unit: ${unit.title}
Lesson id: \`${lesson.id}\`
Lesson title: ${lesson.title}

Brief (what it must cover):
${lesson.brief.trim()}
${problemSpec.length ? `\n${problemSpec.join('\n')}\n` : ''}
Prerequisites (the reader has done these; don't re-teach them):
${prereqs}

Where it sits in the track (stay within this lesson's scope; later lessons cover the rest):
${trackOutline}

Published lessons you may link to as /lesson/<id>: ${linkable.length ? linkable.map((id) => `\`${id}\``).join(', ') : 'none yet'}

${read(`${lesson.kind}.md`)}`;
}

/** Follow-up message listing what failed validation or the solution check. */
export function repairPrompt(issues: Issue[], failures: CheckResult[]): string {
  const lines = [
    ...issues.map((i) => `- ${i.file.split('/_drafts/')[1]?.split('/').slice(1).join('/') || i.file}: ${i.message}`),
    ...failures.map((f) => `- ${f.item}: ${f.message}${f.details ? `\n${f.details.replace(/^/gm, '    ')}` : ''}`),
  ];
  return `Your lesson has these problems:

${lines.join('\n')}

Fix them. If a test's expected value is wrong, correct the test; if the solution is wrong, fix the solution. Reply
with only the files that change, each in full, in the same <file path="..."> format.`;
}
