import type { HighlighterCore } from 'shiki/core';

/** Languages we highlight; anything else is shown as plain text. */
const LANGS = {
  cpp: () => import('shiki/langs/cpp.mjs'),
  python: () => import('shiki/langs/python.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'),
  bash: () => import('shiki/langs/bash.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  sql: () => import('shiki/langs/sql.mjs'),
};

const ALIASES: Record<string, keyof typeof LANGS> = {
  'c++': 'cpp',
  cc: 'cpp',
  c: 'cpp',
  h: 'cpp',
  hpp: 'cpp',
  py: 'python',
  ts: 'typescript',
  js: 'javascript',
  sh: 'bash',
  shell: 'bash',
};

export function resolveLang(lang: string | undefined): keyof typeof LANGS | null {
  if (!lang) return null;
  const l = lang.toLowerCase();
  if (l in LANGS) return l as keyof typeof LANGS;
  return ALIASES[l] ?? null;
}

let highlighter: Promise<HighlighterCore> | null = null;

function getHighlighter(): Promise<HighlighterCore> {
  highlighter ??= (async () => {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
    ]);
    return createHighlighterCore({
      themes: [import('shiki/themes/github-dark-default.mjs'), import('shiki/themes/github-light-default.mjs')],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    });
  })();
  return highlighter;
}

/** Highlighted HTML for both themes (colors come from CSS variables), or null for unknown languages. */
export async function highlight(code: string, lang: string | undefined): Promise<string | null> {
  const resolved = resolveLang(lang);
  if (!resolved) return null;
  const hl = await getHighlighter();
  if (!hl.getLoadedLanguages().includes(resolved)) await hl.loadLanguage(LANGS[resolved]);
  return hl.codeToHtml(code, {
    lang: resolved,
    themes: { dark: 'github-dark-default', light: 'github-light-default' },
    defaultColor: false,
  });
}
