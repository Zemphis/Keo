// Validates content/ and builds it into public/content/*.json.
//   npm run build:content            build, and add newly shipped ids to content/ids.lock.json
//   npm run build:content -- --check validate only; fail if ids.lock.json is out of date (CI)
// Reference solutions are run by `npm run check:content`, not here, so builds stay fast.
import { join } from 'node:path';
import { buildContent, formatIssues, lockPath, writeLock, writeOutput } from './content/build.ts';
import { contentPaths, relPath } from './content/load.ts';

const check = process.argv.includes('--check');
const paths = contentPaths(process.cwd());
const t0 = performance.now();
const result = buildContent(paths);

if (result.issues.length) {
  console.error(`build-content: ${result.issues.length} problem(s)\n${formatIssues(result.issues)}`);
  process.exit(1);
}
if (result.lockChanged) {
  if (check) {
    console.error('build-content: content/ids.lock.json is out of date. Run `npm run build:content` and commit it.');
    process.exit(1);
  }
  writeLock(paths, result.lock);
  console.log(`build-content: updated ${relPath(paths, lockPath(paths))} (commit it)`);
}
if (!check) writeOutput(join(paths.root, 'public', 'content'), result);
const cards = result.lessons.reduce((n, l) => n + l.cards.length, 0);
console.log(
  `build-content: ${result.lessons.length} lesson(s), ${cards} card(s) ${check ? 'valid' : 'built'} in ${(performance.now() - t0).toFixed(0)} ms`,
);
