import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BUDGET, checkBudget } from './budget.ts';

describe('checkBudget', () => {
  let dir: string;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const put = (path: string, data: string | Buffer) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), data);
  };

  it('measures the entry, the largest lazy chunk and the offline store, and flags what is over', () => {
    dir = mkdtempSync(join(tmpdir(), 'keo-budget-'));
    put(
      'index.html',
      '<script type="module" crossorigin src="/assets/index-aaaaaaaa.js"></script>' +
        '<link rel="modulepreload" crossorigin href="/assets/vendor-bbbbbbbb.js">' +
        '<link rel="stylesheet" crossorigin href="/assets/index-cccccccc.css">',
    );
    put('assets/index-aaaaaaaa.js', 'x'.repeat(10_000)); // compresses to almost nothing
    put('assets/vendor-bbbbbbbb.js', randomBytes(30 * 1024)); // incompressible: ~30 kB gz
    put('assets/index-cccccccc.css', 'a{}');
    put('assets/Page-dddddddd.js', randomBytes(5 * 1024));
    put('assets/cpp-eeeeeeee.js', randomBytes(400 * 1024)); // a grammar: not counted
    put('assets/llvm.core-ffffffff.wasm', randomBytes(1024)); // a runtime: not stored up front

    const r = checkBudget(dir);
    expect(r.entryJsKb).toBeGreaterThan(29);
    expect(r.entryJsKb).toBeLessThan(33);
    expect(r.largestLazy.file).toBe('assets/Page-dddddddd.js');
    expect(r.over).toEqual([]);

    const tight = checkBudget(dir, { ...BUDGET, entryJsKb: 10 });
    expect(tight.over).toHaveLength(1);
    expect(tight.over[0]).toMatch(/^entry JavaScript: \d+\.\d kB gz \(budget 10 kB gz\)$/);
  });
});
