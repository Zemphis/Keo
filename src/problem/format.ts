import type { Signature } from '../content/schema';

/** A test value as C++-ish literal text: JSON with a space after each comma, e.g. `[1, 2, "a"]`. */
export function formatValue(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(formatValue).join(', ')}]`;
  if (v === undefined) return '';
  return JSON.stringify(v);
}

/** One line per parameter: `readings = [1, 2]`. */
export function formatArgs(signature: Signature, args: unknown[]): { name: string; value: string }[] {
  return signature.params.map((p, i) => ({ name: p.name, value: formatValue(args[i]) }));
}

/** The function the tests call, e.g. `int longestRun(vector<int> readings, int k)`. */
export function formatSignature(signature: Signature): string {
  return `${signature.returns} ${signature.function}(${signature.params.map((p) => `${p.type} ${p.name}`).join(', ')})`;
}

/** "850 ms", "1.24 s" */
export function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`;
}
