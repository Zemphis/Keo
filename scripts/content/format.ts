// Formats lesson files with the repo's Prettier config, so generated and edited lessons pass `npm run format:check`
// without a manual pass. Files Prettier has no parser for (e.g. .cpp) are left alone.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as prettier from 'prettier';

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)],
  );
}

/** Formats every Markdown, YAML and JSON file under `dir`. Returns the paths (relative to `dir`) it changed. */
export async function formatDir(dir: string): Promise<string[]> {
  const changed: string[] = [];
  for (const file of listFiles(dir)) {
    // The caller chose the folder, so never skip a file as ignored (e.g. under node_modules/.cache in tests).
    const { inferredParser } = await prettier.getFileInfo(file, { withNodeModules: true });
    if (!inferredParser) continue;
    const source = readFileSync(file, 'utf8');
    const options = (await prettier.resolveConfig(file)) ?? {};
    const formatted = await prettier.format(source, { ...options, filepath: file });
    if (formatted !== source) {
      writeFileSync(file, formatted);
      changed.push(relative(dir, file).replace(/\\/g, '/'));
    }
  }
  return changed;
}
