import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildManifest, classify, injectManifest } from './manifest.ts';

describe('classify', () => {
  it('precaches the shell and content', () => {
    for (const p of [
      'index.html',
      'assets/index-abc.js',
      'assets/index-abc.css',
      'content/lessons/x.json',
      'favicon.svg',
    ])
      expect(classify(p)).toBe('precache');
    expect(classify('assets/inter-latin-wght-normal-Dx4kXJAl.woff2')).toBe('precache');
    expect(classify('toolchain/stamp.json')).toBe('precache');
  });

  it('leaves the runtimes for first use', () => {
    expect(classify('assets/llvm.core-Ut625A44.wasm')).toBe('cpp');
    expect(classify('assets/llvm-resources-CFafqHpw.tar')).toBe('cpp');
    expect(classify('toolchain/stl.h.pch')).toBe('cpp');
    expect(classify('pyodide/314.0.8/python_stdlib.zip')).toBe('python');
  });

  it('skips font fallbacks, maps and the worker itself', () => {
    for (const p of ['assets/KaTeX_Main-Regular-a.woff', 'assets/KaTeX_Main-Regular-a.ttf', 'sw.js', 'assets/x.js.map'])
      expect(classify(p)).toBeNull();
  });
});

describe('buildManifest', () => {
  let dir: string;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const put = (path: string, data: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), data);
  };

  it('lists files with revisions, and the runtimes by the URLs they are requested at', () => {
    dir = mkdtempSync(join(tmpdir(), 'keo-offline-'));
    put('index.html', '<html>');
    put('assets/index-abc.js', 'js');
    put('content/curriculum.json', '{}');
    put('assets/llvm.core-Ut625A44.wasm', 'wasm!');
    put('toolchain/stamp.json', JSON.stringify({ key: 'db4efd9977f350503d7d766516b98671' }));
    put('toolchain/stl.h', 'h');
    put('pyodide/314/pyodide.asm.wasm', 'py');
    put('sw.js', 'self.__KEO_MANIFEST = null;');

    const m = buildManifest(dir);
    expect(m.precache.map((e) => e.url)).toEqual([
      'assets/index-abc.js',
      'content/curriculum.json',
      './',
      'toolchain/stamp.json',
    ]);
    expect(m.runtimes.cpp).toEqual([
      { url: 'assets/llvm.core-Ut625A44.wasm', bytes: 5 },
      { url: 'toolchain/stl.h?v=db4efd9977f35050', bytes: 1 },
    ]);
    expect(m.runtimes.python).toEqual([{ url: 'pyodide/314/pyodide.asm.wasm', bytes: 2 }]);

    const before = m.version;
    put('content/curriculum.json', '{"changed":true}');
    const after = buildManifest(dir);
    expect(after.version).not.toBe(before);
    expect(after.precache.find((e) => e.url === 'assets/index-abc.js')!.rev).toBe(
      m.precache.find((e) => e.url === 'assets/index-abc.js')!.rev,
    );

    expect(injectManifest('a;\nself.__KEO_MANIFEST = null;\nb;', m)).toContain(
      `self.__KEO_MANIFEST = {"version":"${before}"`,
    );
    expect(() => injectManifest('nothing here', m)).toThrow();
  });
});
