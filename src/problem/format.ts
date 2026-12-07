import type { Language } from '../content/language';
import { formatPythonSignature, pythonSignature } from '../content/language';
import type { BuiltProblem, Signature } from '../content/schema';

/** A test value as C++-ish literal text: JSON with a space after each comma, e.g. `[1, 2, "a"]`. */
export function formatValue(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(formatValue).join(', ')}]`;
  if (v === undefined) return '';
  return JSON.stringify(v);
}

/** Python literals: `True`/`False` instead of JSON's booleans. */
export function formatPythonValue(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(formatPythonValue).join(', ')}]`;
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (v === null) return 'None';
  if (v === undefined) return '';
  return JSON.stringify(v);
}

/** A test value in a language's literal syntax. */
export const valueIn = (language: Language) => (language === 'python' ? formatPythonValue : formatValue);

/** One line per parameter: `readings = [1, 2]` (Python uses its snake_case parameter names). */
export function formatArgs(
  signature: Signature,
  args: unknown[],
  language: Language = 'cpp',
  pyFunction?: string,
): { name: string; value: string }[] {
  const names =
    language === 'python'
      ? pythonSignature(signature, pyFunction).params.map((p) => p.name)
      : signature.params.map((p) => p.name);
  return signature.params.map((_, i) => ({ name: names[i], value: valueIn(language)(args[i]) }));
}

/** The function the tests call, e.g. `int longestRun(vector<int> readings, int k)`. */
export function formatSignature(signature: Signature): string {
  return `${signature.returns} ${signature.function}(${signature.params.map((p) => `${p.type} ${p.name}`).join(', ')})`;
}

/** The function the tests call in a language: the C++ signature, or `def longest_run(readings: list[int], k: int) -> int`. */
export function signatureIn(problem: Pick<BuiltProblem, 'signature' | 'python'>, language: Language): string {
  return language === 'python'
    ? formatPythonSignature(pythonSignature(problem.signature, problem.python?.function))
    : formatSignature(problem.signature);
}

/** "850 ms", "1.24 s" */
export function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`;
}
