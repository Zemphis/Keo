// Dev server only: a small JSON API under /__keo/review/ that the /dev/review page uses to list, edit, check,
// approve and discard drafts in content/_drafts/. Nothing here exists in production builds.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import type { ReviewCheckResponse, ReviewDraft, ReviewDraftSummary } from '../../src/content/review.ts';
import { LESSON_FILES, PROBLEM_FILES } from '../../tools/generate/files.ts';
import { checkLesson } from './checkLesson.ts';
import { approveDraft, draftContext, draftIds, loadDraft, moveDir, type DraftContext } from './drafts.ts';
import { contentPaths, draftDirFor, PYTHON_VARIANT_FILES, type ContentPaths } from './load.ts';

const PREFIX = '/__keo/review/';
const EDITABLE = new Set<string>([...LESSON_FILES, ...PROBLEM_FILES, ...PYTHON_VARIANT_FILES]);

function draftPayload(paths: ContentPaths, id: string, ctx?: DraftContext): ReviewDraft {
  const d = loadDraft(paths, id, ctx);
  const files: Record<string, string> = {};
  for (const f of EDITABLE) {
    const full = join(d.dir, f);
    if (existsSync(full)) files[f] = readFileSync(full, 'utf8');
  }
  return {
    id,
    title: d.place?.lesson.title ?? id,
    kind: d.place?.lesson.kind ?? null,
    track: d.place?.track.title ?? null,
    unit: d.place?.unit.title ?? null,
    brief: d.place?.lesson.brief ?? null,
    replacesApproved: d.replacesApproved,
    overlay: d.overlay,
    language: d.place?.lesson.language ?? null,
    files,
    lesson: d.lesson,
    issues: d.issues.map((i) => ({ file: i.file.replace(/^.*?_drafts\/[^/]+\//, ''), message: i.message })),
  };
}

async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as T;
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

export function reviewPlugin(): Plugin {
  return {
    name: 'keo-review',
    apply: 'serve',
    configureServer(server) {
      const paths = contentPaths(server.config.root);
      const exists = (id: string) => draftIds(paths).includes(id);

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(PREFIX)) return next();
        try {
          const [route, rawId, action] = req.url.slice(PREFIX.length).split('?')[0].split('/');
          const id = decodeURIComponent(rawId ?? '');
          if (route !== 'drafts') return send(res, 404, { error: 'not found' });

          if (!id && req.method === 'GET') {
            const ctx = draftContext(paths);
            const list: ReviewDraftSummary[] = draftIds(paths).map((d) => {
              const p = draftPayload(paths, d, ctx);
              return {
                id: d,
                title: p.title,
                kind: p.kind,
                issueCount: p.issues.length,
                replacesApproved: p.replacesApproved,
                overlay: p.overlay,
              };
            });
            return send(res, 200, list);
          }
          if (!exists(id)) return send(res, 404, { error: `no draft "${id}"` });

          if (!action && req.method === 'GET') return send(res, 200, draftPayload(paths, id));

          if (action === 'file' && req.method === 'PUT') {
            const { path, text } = await readJson<{ path: string; text: string }>(req);
            if (!EDITABLE.has(path)) return send(res, 400, { error: `can't edit "${path}"` });
            const full = join(draftDirFor(paths, id), path);
            mkdirSync(join(full, '..'), { recursive: true });
            writeFileSync(full, text.replace(/\r\n/g, '\n'));
            return send(res, 200, draftPayload(paths, id));
          }

          if (action === 'check' && req.method === 'POST') {
            const d = loadDraft(paths, id);
            if (!d.lesson)
              return send(res, 200, { ok: false, results: [], issues: d.issues.length } satisfies ReviewCheckResponse);
            const results = await checkLesson(d.lesson, { root: paths.root });
            return send(res, 200, { ok: results.every((r) => r.ok), results, issues: 0 } satisfies ReviewCheckResponse);
          }

          if (action === 'approve' && req.method === 'POST') {
            const { confirmed } = await readJson<{ confirmed?: boolean }>(req);
            if (!confirmed) return send(res, 400, { error: 'confirm the review checklist first' });
            const d = loadDraft(paths, id);
            if (!d.lesson) return send(res, 400, { error: 'fix the validation problems first' });
            const failing = (await checkLesson(d.lesson, { root: paths.root })).filter((r) => !r.ok);
            if (failing.length)
              return send(res, 400, { error: `code checks fail: ${failing.map((f) => f.item).join(', ')}` });
            const result = await approveDraft(paths, id);
            if (!result.ok)
              return send(res, 400, { error: result.issues.map((i) => `${i.file}: ${i.message}`).join('\n') });
            return send(res, 200, { ok: true });
          }

          if (!action && req.method === 'DELETE') {
            // Moved aside rather than deleted, in case it was a mistake.
            moveDir(draftDirFor(paths, id), join(paths.drafts, '_discarded', `${id}-${Date.now()}`));
            return send(res, 200, { ok: true });
          }

          return send(res, 405, { error: 'unsupported request' });
        } catch (e) {
          return send(res, 500, { error: (e as Error).message });
        }
      });
    },
  };
}
