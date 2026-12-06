import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildContent, writeLock } from './build.ts';
import { contentPaths, type ContentPaths } from './load.ts';

const FIXTURE = join(import.meta.dirname, '__fixtures__', 'valid');

let paths: ContentPaths;
beforeEach(() => {
  const root = mkdtempSync(join(tmpdir(), 'keo-content-'));
  cpSync(FIXTURE, root, { recursive: true });
  paths = contentPaths(root, 'content');
});
afterEach(() => rmSync(paths.root, { recursive: true, force: true }));

const file = (p: string) => join(paths.content, p);
const edit = (p: string, fn: (s: string) => string) => writeFileSync(file(p), fn(readFileSync(file(p), 'utf8')));
const messages = () => buildContent(paths).issues.map((i) => `${i.file}: ${i.message}`);

describe('buildContent', () => {
  it('builds a valid tree, dropping syllabus lessons that have no folder yet', () => {
    const r = buildContent(paths);
    expect(r.issues).toEqual([]);
    expect(r.index?.tracks[0].units[0].lessons.map((l) => l.id)).toEqual(['alpha', 'beta']);
    const beta = r.lessons.find((l) => l.id === 'beta')!;
    expect(beta.problem?.compare).toEqual({ mode: 'exact' });
    expect(beta.problem?.tests.filter((t) => t.hidden)).toHaveLength(3);
    expect(beta.version).toBe(1);
    expect(r.lock.cards).toEqual(['alpha:cloze', 'alpha:front', 'beta:cloze', 'beta:front']);
    expect(r.lockChanged).toBe(true);
  });

  it('rejects ids that do not belong to the lesson, and duplicates', () => {
    edit('t/u1/alpha/cards.yaml', (s) => s.replace('alpha:cloze', 'beta:cloze').replace('alpha:front', 'alpha:x'));
    edit('t/u1/alpha/drills.yaml', (s) => s.replace('alpha:blank', 'alpha:pick'));
    expect(messages()).toEqual(
      expect.arrayContaining([
        expect.stringContaining('beta:cloze: id must start with "alpha:"'),
        expect.stringContaining('alpha:pick: duplicate id'),
      ]),
    );
  });

  it('reserves the card slug "problem" for the lesson problem review item', () => {
    edit('t/u1/beta/cards.yaml', (s) => s.replace('beta:front', 'beta:problem'));
    expect(messages()).toEqual(
      expect.arrayContaining([expect.stringContaining('beta:problem: the slug "problem" is reserved')]),
    );
  });

  it('reports schema errors with the file and item', () => {
    edit('t/u1/alpha/drills.yaml', (s) => s.replace('answer: 1', 'answer: 5'));
    edit('t/u1/alpha/cards.yaml', (s) => s.replace('{{O(1)}}', 'O(1)'));
    expect(messages()).toEqual(
      expect.arrayContaining([
        'content/t/u1/alpha/drills.yaml: alpha:pick: answer 5 is out of range',
        expect.stringMatching(/alpha\/cards\.yaml: \[1\] alpha:cloze: text: needs at least one \{\{deletion\}\}/),
      ]),
    );
  });

  it('fails on missing and mistyped tests', () => {
    edit('t/u1/beta/problem/tests.yaml', (s) =>
      s
        .replace('expected: [5]', 'expected: 5')
        .replace(/^.*\[\[2, 2, 2\]\].*$/m, '')
        .replace(/.*\[\[\]\].*/, ''),
    );
    const m = messages();
    expect(m).toContain('content/t/u1/beta/problem/tests.yaml: [1]: expected must be a list');
    expect(m).toContain('content/t/u1/beta/problem/tests.yaml: needs at least 3 hidden tests (has 1)');
  });

  it('fails on broken links', () => {
    edit('t/u1/alpha/notes.md', (s) => s.replace('/lesson/beta', '/lesson/gamma') + '\n[x](./local.md)\n');
    expect(messages()).toEqual([
      'content/t/u1/alpha/notes.md: broken link: no lesson "gamma" (approved lessons only)',
      'content/t/u1/alpha/notes.md: unsupported link "./local.md": use https://… or /lesson/<id>',
    ]);
  });

  it('protects shipped ids', () => {
    writeLock(paths, buildContent(paths).lock);
    expect(buildContent(paths).lockChanged).toBe(false);
    edit('t/u1/alpha/cards.yaml', (s) => s.replace('alpha:front', 'alpha:renamed'));
    expect(messages()).toEqual([expect.stringContaining('shipped card "alpha:front" is gone')]);

    const lock = buildContent(paths).lock;
    writeLock(paths, { ...lock, retired: ['alpha:front'] });
    expect(messages()).toEqual([]);
  });

  it('requires the folder to match the syllabus place and kind', () => {
    edit('syllabus.yaml', (s) => s.replace('kind: coding', 'kind: concept'));
    expect(messages()).toEqual([expect.stringContaining('concept lessons must not have a problem')]);
  });

  it("checks the problem's difficulty and tags against the syllabus", () => {
    const ask = (extra: string) =>
      edit('syllabus.yaml', (s) => s.replace('brief: A coding lesson.', `brief: A coding lesson.\n${extra}`));
    ask('            difficulty: easy\n            tags: [arrays]');
    expect(messages()).toEqual([]);
    edit('syllabus.yaml', (s) => s.replace('difficulty: easy', 'difficulty: hard').replace('[arrays]', '[arrays, dp]'));
    expect(messages()).toEqual([
      expect.stringContaining('difficulty is easy but syllabus.yaml asks for hard'),
      expect.stringContaining('tags must include dp'),
    ]);
  });

  it('allows difficulty and tags only on coding lessons', () => {
    edit('syllabus.yaml', (s) =>
      s.replace('brief: A concept lesson.', 'brief: A concept lesson.\n            tags: [x]'),
    );
    expect(messages()).toEqual([expect.stringContaining('lesson alpha: difficulty and tags are for coding lessons')]);
  });
});
