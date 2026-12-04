// Generates lesson drafts with Claude into content/_drafts/<lesson-id>/, then validates them and runs their code.
// Problems found are sent back to the model for up to --repairs rounds. Review and approve drafts at /dev/review.
//
//   npm run generate -- big-o hash-maps        these lessons
//   npm run generate -- --next 3               the next 3 syllabus lessons with no draft or approved folder
//   options: --model <id> (default claude-opus-5-5), --effort low|medium|high|xhigh|max (default high),
//            --repairs <n> (default 2), --force (overwrite an existing draft), --print-prompt (no API call)
//
// Needs ANTHROPIC_API_KEY (from the environment or .env.local) or an `ant auth login` profile.
import Anthropic from '@anthropic-ai/sdk';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { approvedLessonIds } from '../../scripts/content/build.ts';
import { checkLesson } from '../../scripts/content/checkLesson.ts';
import { loadDraft } from '../../scripts/content/drafts.ts';
import { contentPaths, draftDirFor, loadSyllabus } from '../../scripts/content/load.ts';
import { formatDir } from '../../scripts/content/format.ts';
import { parseFileBlocks, writeFiles } from './files.ts';
import { lessonPrompt, repairPrompt, systemPrompt } from './prompt.ts';

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
type Effort = (typeof EFFORTS)[number];

// ---- arguments ------------------------------------------------------------------------------------------------
const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const option = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const valueFlags = new Set(['--model', '--effort', '--repairs', '--next']);
const ids = argv.filter((a, i) => !a.startsWith('--') && !valueFlags.has(argv[i - 1] ?? ''));
const model = option('model') ?? 'claude-opus-5-5';
const effort = (option('effort') ?? 'high') as Effort;
const repairs = Number(option('repairs') ?? 2);
const next = option('next') ? Number(option('next')) : 0;
if (!EFFORTS.includes(effort)) throw new Error(`--effort must be one of ${EFFORTS.join(', ')}`);

const paths = contentPaths(process.cwd());
const { syllabus, places, issues: syllabusIssues } = loadSyllabus(paths);
if (!syllabus) {
  console.error(syllabusIssues.map((i) => `${i.file}: ${i.message}`).join('\n'));
  process.exit(1);
}
const approved = approvedLessonIds(paths);

let targets = ids;
if (next > 0) {
  const todo = [...places.keys()].filter((id) => !approved.has(id) && !existsSync(draftDirFor(paths, id)));
  targets = [...targets, ...todo.slice(0, next)];
}
if (!targets.length) {
  console.error(
    'generate: name lesson ids, or use --next <n>. See the comment at the top of tools/generate/generate.ts.',
  );
  process.exit(1);
}
for (const id of targets)
  if (!places.has(id)) {
    console.error(`generate: "${id}" is not in content/syllabus.yaml`);
    process.exit(1);
  }

// ---- client ---------------------------------------------------------------------------------------------------
if (!process.env.ANTHROPIC_API_KEY && existsSync('.env.local')) {
  // Only the API key; the app's VITE_* settings stay out of this process.
  const key = parseEnv(readFileSync('.env.local', 'utf8')).ANTHROPIC_API_KEY;
  if (key) process.env.ANTHROPIC_API_KEY = key;
}
const printOnly = flag('print-prompt');
const client = printOnly ? null : new Anthropic();

// Opus 5.5 list prices per million tokens, for the cost estimate printed after each lesson.
const PRICE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 };
let totalCost = 0;

async function ask(messages: Anthropic.Beta.BetaMessageParam[]) {
  const stream = client!.beta.messages.stream({
    model,
    max_tokens: 64_000,
    betas: ['server-side-fallback-2026-07-01'],
    // If the model declines (a false positive on, say, security-flavoured content), the API retries on a fallback.
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort },
    system: [{ type: 'text', text: systemPrompt(), cache_control: { type: 'ephemeral' } }],
    messages,
  });
  const message = await stream.finalMessage();
  const u = message.usage;
  const cost =
    (u.input_tokens * PRICE.input +
      u.output_tokens * PRICE.output +
      (u.cache_read_input_tokens ?? 0) * PRICE.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite) /
    1e6;
  totalCost += cost;
  console.log(
    `  ${message.model}: ${u.input_tokens} in (+${u.cache_read_input_tokens ?? 0} cached), ${u.output_tokens} out, ~$${cost.toFixed(2)}`,
  );
  if (message.stop_reason === 'refusal')
    throw new Error(`the model declined (${message.stop_details?.category ?? 'no category'})`);
  if (message.stop_reason === 'max_tokens') throw new Error('the reply hit max_tokens before finishing');
  const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  return { message, text };
}

// ---- one lesson -----------------------------------------------------------------------------------------------
async function generate(id: string): Promise<boolean> {
  const place = places.get(id)!;
  const dir = draftDirFor(paths, id);
  const prompt = lessonPrompt({ syllabus: syllabus!, place, approved });
  if (printOnly) {
    console.log(`===== system =====\n${systemPrompt()}\n\n===== user (${id}) =====\n${prompt}\n`);
    return true;
  }
  if (existsSync(dir)) {
    if (!flag('force')) {
      console.error(`generate: ${id}: a draft already exists (use --force to replace it)`);
      return false;
    }
    rmSync(dir, { recursive: true, force: true });
  }
  if (approved.has(id)) console.log(`  note: ${id} is already approved; approving this draft would replace it`);

  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: prompt }];
  const log: unknown[] = [];
  let ok = false;
  for (let round = 0; round <= repairs; round++) {
    console.log(round === 0 ? `${id}: generating with ${model} (${effort})` : `${id}: repair round ${round}`);
    const { message, text } = await ask(messages);
    log.push({ round, usage: message.usage, text });
    // Keep the full content (thinking blocks included) so the follow-up continues the same conversation.
    messages.push({ role: 'assistant', content: message.content });

    const { files, rejected } = parseFileBlocks(text);
    if (rejected.length) console.log(`  ignored unexpected files: ${rejected.join(', ')}`);
    if (!files.size && round === 0) throw new Error('the reply contained no <file> blocks');
    writeFiles(dir, files);
    await formatDir(dir); // so the reviewer sees the files as they will ship

    const draft = loadDraft(paths, id);
    const failures = draft.lesson ? (await checkLesson(draft.lesson, { root: paths.root })).filter((r) => !r.ok) : [];
    for (const i of draft.issues) console.log(`  ✗ ${i.file}: ${i.message}`);
    for (const f of failures) console.log(`  ✗ ${f.item}: ${f.message}`);
    if (!draft.issues.length && !failures.length) {
      ok = true;
      break;
    }
    if (round < repairs) messages.push({ role: 'user', content: repairPrompt(draft.issues, failures) });
  }

  const logDir = join(paths.drafts, '_logs');
  mkdirSync(logDir, { recursive: true });
  writeFileSync(join(logDir, `${id}-${Date.now()}.json`), JSON.stringify({ id, model, effort, log }, null, 2));
  console.log(
    ok
      ? `${id}: draft ready in content/_drafts/${id}/ — review it at /dev/review`
      : `${id}: draft still has problems after ${repairs} repair round(s); fix it at /dev/review`,
  );
  return ok;
}

let failed = 0;
for (const id of targets) {
  try {
    if (!(await generate(id))) failed++;
  } catch (e) {
    failed++;
    if (e instanceof Anthropic.AuthenticationError)
      console.error('generate: authentication failed. Set ANTHROPIC_API_KEY in .env.local (see docs/content.md).');
    else if (e instanceof Anthropic.RateLimitError) console.error(`generate: ${id}: rate limited; try again later`);
    else if (e instanceof Anthropic.APIError) console.error(`generate: ${id}: API error ${e.status}: ${e.message}`);
    else console.error(`generate: ${id}: ${(e as Error).message}`);
  }
}
if (!printOnly) console.log(`generate: done, ~$${totalCost.toFixed(2)} total`);
if (failed) process.exitCode = 1;
