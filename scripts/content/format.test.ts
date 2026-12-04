import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formatDir } from './format.ts';

let dir: string;
// Inside the repo, like real drafts, so Prettier picks up the repo's .prettierrc.json.
const cacheDir = join(import.meta.dirname, '../../node_modules/.cache/keo');
beforeEach(() => {
  mkdirSync(cacheDir, { recursive: true });
  dir = mkdtempSync(join(cacheDir, 'format-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('formatDir', () => {
  it('formats Markdown and YAML in nested folders and leaves C++ alone', async () => {
    mkdirSync(join(dir, 'problem'));
    writeFileSync(join(dir, 'notes.md'), 'Some *emphasis*.\n\n\n|a|b|\n|-|-|\n|1|2|\n');
    writeFileSync(join(dir, 'drills.yaml'), '- id:   x\n  choices: [ "a",  "b" ]\n');
    const cpp = 'int  f( ) {return 1;}\n';
    writeFileSync(join(dir, 'problem', 'solution.cpp'), cpp);
    writeFileSync(join(dir, 'problem', 'tests.yaml'), 'ok: true\n');

    const changed = await formatDir(dir);
    expect(changed.sort()).toEqual(['drills.yaml', 'notes.md']);
    expect(readFileSync(join(dir, 'notes.md'), 'utf8')).toBe(
      'Some _emphasis_.\n\n| a   | b   |\n| --- | --- |\n| 1   | 2   |\n',
    );
    expect(readFileSync(join(dir, 'drills.yaml'), 'utf8')).toBe("- id: x\n  choices: ['a', 'b']\n");
    expect(readFileSync(join(dir, 'problem', 'solution.cpp'), 'utf8')).toBe(cpp);

    // A second run has nothing left to do.
    expect(await formatDir(dir)).toEqual([]);
  });
});
