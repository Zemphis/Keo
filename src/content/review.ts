// Shapes of the dev-only review API (/__keo/review/, scripts/content/reviewPlugin.ts) shared with /dev/review.
import type { Language } from './language.ts';
import type { BuiltLesson, LessonKind } from './schema.ts';

export interface ReviewIssue {
  /** Path inside the draft folder, e.g. `problem/tests.yaml`. */
  file: string;
  message: string;
}

export interface ReviewDraftSummary {
  id: string;
  title: string;
  kind: LessonKind | null;
  issueCount: number;
  replacesApproved: boolean;
  /** Files to add to an approved lesson (e.g. its Python variant) rather than a whole lesson. */
  overlay: boolean;
}

export interface ReviewDraft {
  id: string;
  title: string;
  kind: LessonKind | null;
  track: string | null;
  unit: string | null;
  brief: string | null;
  replacesApproved: boolean;
  overlay: boolean;
  /** The lesson's own language, for lessons about one language. */
  language: Language | null;
  /** Editable files by path (for an overlay draft, only the files it adds or replaces). */
  files: Record<string, string>;
  /** Null while the draft has validation issues. */
  lesson: BuiltLesson | null;
  issues: ReviewIssue[];
}

export interface ReviewCheckResult {
  item: string;
  ok: boolean;
  message: string;
  details?: string;
  cached?: boolean;
}

export interface ReviewCheckResponse {
  ok: boolean;
  results: ReviewCheckResult[];
  /** Validation issues that kept the code checks from running. */
  issues: number;
}

const BASE = '/__keo/review/drafts';

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  const body = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body;
}

export const reviewApi = {
  list: () => call<ReviewDraftSummary[]>(''),
  get: (id: string) => call<ReviewDraft>(`/${encodeURIComponent(id)}`),
  save: (id: string, path: string, text: string) =>
    call<ReviewDraft>(`/${encodeURIComponent(id)}/file`, { method: 'PUT', body: JSON.stringify({ path, text }) }),
  check: (id: string) => call<ReviewCheckResponse>(`/${encodeURIComponent(id)}/check`, { method: 'POST' }),
  approve: (id: string) =>
    call<{ ok: true }>(`/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ confirmed: true }),
    }),
  discard: (id: string) => call<{ ok: true }>(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
