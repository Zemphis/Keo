// Checks content beyond the schema: compiles and runs every reference solution against all its tests, compiles
// every starter, and verifies predict-output drills. Passing items are cached until they change.
//   npm run check:content                      all approved lessons (also fails if ids.lock.json is stale)
//   npm run check:content -- --drafts          drafts in content/_drafts/ instead
//   npm run check:content -- big-o hash-maps   only these lessons
//   npm run check:content -- --no-cache        re-run everything
import { buildContent, formatIssues } from './content/build.ts';
import { checkLesson } from './content/checkLesson.ts';
import { loadDrafts } from './content/drafts.ts';
import { contentPaths } from './content/load.ts';

const args = process.argv.slice(2);
const drafts = args.includes('--drafts');
const useCache = !args.includes('--no-cache');
const only = new Set(args.filter((a) => !a.startsWith('--')));
const paths = contentPaths(process.cwd());

let lessons;
if (drafts) {
  const loaded = loadDrafts(paths);
  const bad = loaded.filter((d) => d.issues.length);
  for (const d of bad) console.error(`draft ${d.id}: ${d.issues.length} problem(s)\n${formatIssues(d.issues)}`);
  if (bad.length) process.exitCode = 1;
  lessons = loaded.flatMap((d) => (d.lesson ? [d.lesson] : []));
} else {
  const result = buildContent(paths);
  if (result.issues.length) {
    console.error(`check-content: ${result.issues.length} problem(s)\n${formatIssues(result.issues)}`);
    process.exit(1);
  }
  if (result.lockChanged) {
    console.error('check-content: content/ids.lock.json is out of date. Run `npm run build:content` and commit it.');
    process.exit(1);
  }
  lessons = result.lessons;
}
if (only.size) lessons = lessons.filter((l) => only.has(l.id));

let failed = 0;
let total = 0;
const t0 = performance.now();
for (const lesson of lessons) {
  await checkLesson(lesson, {
    root: paths.root,
    useCache,
    onResult: (r) => {
      total++;
      if (!r.ok) failed++;
      console.log(`${r.ok ? '  ok  ' : ' FAIL '} ${r.item}: ${r.message}`);
      if (r.details) console.log(r.details.replace(/^/gm, '        '));
    },
  });
}
console.log(
  `check-content: ${total - failed}/${total} passed across ${lessons.length} lesson(s) in ${((performance.now() - t0) / 1000).toFixed(1)} s`,
);
if (failed) process.exitCode = 1;
