// The generator's reply format: <file path="...">contents</file> blocks. Only known lesson files are accepted,
// so a reply can never write outside the draft folder.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const LESSON_FILES = ['notes.md', 'drills.yaml', 'cards.yaml'] as const;
export const PROBLEM_FILES = [
  'problem/problem.yaml',
  'problem/statement.md',
  'problem/starter.cpp',
  'problem/solution.cpp',
  'problem/editorial.md',
  'problem/tests.yaml',
] as const;
const ALLOWED = new Set<string>([...LESSON_FILES, ...PROBLEM_FILES]);

export interface ParsedFiles {
  files: Map<string, string>;
  /** Paths the reply used that aren't lesson files (ignored). */
  rejected: string[];
}

export function parseFileBlocks(text: string): ParsedFiles {
  const files = new Map<string, string>();
  const rejected: string[] = [];
  for (const m of text.matchAll(/<file path="([^"]+)">\r?\n([\s\S]*?)\r?\n?<\/file>/g)) {
    const path = m[1].trim().replace(/^\.\//, '');
    if (!ALLOWED.has(path)) {
      rejected.push(path);
      continue;
    }
    const body = m[2].replace(/\r\n/g, '\n');
    files.set(path, body.endsWith('\n') ? body : body + '\n');
  }
  return { files, rejected };
}

export function writeFiles(dir: string, files: Map<string, string>) {
  for (const [path, body] of files) {
    const full = join(dir, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, body);
  }
}
