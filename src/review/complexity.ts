// Lenient comparison of typed Big-O answers ("n log n" vs "O(n·log n) average"). Only a hint on the review screen:
// the learner still rates themselves, so a rare false match or miss costs little.

const SUPERSCRIPTS: Record<string, string> = { '²': '^2', '³': '^3', ⁿ: '^n', '¹': '^1', '⁰': '^0' };
const WORDS: Record<string, string> = {
  constant: '1',
  linear: 'n',
  quadratic: 'n^2',
  cubic: 'n^3',
  logarithmic: 'logn',
};
const FILLER =
  /\b(average|avg|amortized|amortised|worst|best|case|expected|time|space|extra|auxiliary|aux|overall|total)\b/g;

/** The part inside the first O(…), Θ(…) or Ω(…), if there is one. */
function innerOf(s: string): string {
  const m = /(?:^|[^a-z])[oθω]\s*\(/i.exec(s);
  if (!m) return s;
  let depth = 0;
  const start = m.index + m[0].length;
  for (let i = start; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      if (depth === 0) return s.slice(start, i);
      depth--;
    }
  }
  return s.slice(start);
}

/** A canonical form: terms of a sum sorted, factors of a product sorted, notation unified. */
export function canonicalComplexity(raw: string): string {
  let s = raw.trim().toLowerCase();
  for (const [sup, rep] of Object.entries(SUPERSCRIPTS)) s = s.split(sup).join(rep);
  s = innerOf(s);
  s = s.replace(FILLER, ' ');
  s = s.replace(/\b(constant|linear|quadratic|cubic|logarithmic)\b/g, (w) => WORDS[w]);
  s = s
    .replace(/\*\*/g, '^')
    .replace(/[{}]/g, '')
    .replace(/\b(?:lg|ln|log_?\d*)\b/g, 'log')
    .replace(/log\s*\(\s*([a-z0-9]+)\s*\)/g, 'log$1')
    .replace(/[\s*·×⋅.]+/g, '');
  const terms = s.split('+').filter(Boolean);
  const factor =
    /log(?:[a-z]|\d+)|sqrt\([^)]*\)|\([^)]*\)(?:\^[a-z0-9]+)?|[a-z](?:\^[a-z0-9]+)?|\d+(?:\^[a-z0-9]+)?|./g;
  return terms
    .map((t) => (t.match(factor) ?? []).sort().join(''))
    .sort()
    .join('+');
}

export function complexityMatches(answer: string, expected: string): boolean {
  if (!answer.trim()) return false;
  return canonicalComplexity(answer) === canonicalComplexity(expected);
}

/** True when two code snippets differ only in whitespace. */
export function sameCode(a: string, b: string): boolean {
  const squash = (s: string) => s.replace(/\s+/g, '');
  return squash(a) !== '' && squash(a) === squash(b);
}
