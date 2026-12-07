// The protocol every language's test harness speaks, and grading what it prints. The harness reads the tests from
// stdin and reports each one on stdout:
//   stdin:  "<n>\n" then one JSON array of arguments per line.
//   stdout: for test i, "\x1eKEO:BEGIN i\n", whatever the user's code prints, then "\n\x1eKEO:RESULT i <json>\n".
// Values travel as JSON so TypeScript can compare them with the expected values from tests.yaml.
import { parseCppType, type CppType } from '../../content/cppTypes.ts';
import type { Signature } from '../../content/schema.ts';

const MARK = '\x1eKEO:';
/** Printed as the harness starts each test: the runner restarts its per-test clock when it sees one. */
export const TEST_START_MARKER = `${MARK}BEGIN `;

export interface HarnessOptions {
  signature: Signature;
  /** For `returns: void`: the parameter whose final value is the result. */
  output?: string;
}

/** stdin for the harness. */
export function encodeTestInput(tests: { args: unknown[] }[]): string {
  return `${tests.length}\n${tests.map((t) => JSON.stringify(t.args)).join('\n')}\n`;
}

export interface HarnessTestOutput {
  /** What the user's code printed during this test. */
  stdout: string;
  /** The returned value, or undefined if the program stopped before returning (crash, timeout). */
  result?: unknown;
}

/** Splits harness stdout into per-test output. Tests the program never reached are missing from the array. */
export function parseHarnessOutput(stdout: string): HarnessTestOutput[] {
  const out: HarnessTestOutput[] = [];
  const parts = stdout.split(MARK);
  for (const part of parts.slice(1)) {
    const begin = /^BEGIN (\d+)\n/.exec(part);
    if (begin) {
      out[Number(begin[1])] = { stdout: part.slice(begin[0].length) };
      continue;
    }
    const res = /^RESULT (\d+) (.*)\n?$/s.exec(part);
    if (res) {
      const t = out[Number(res[1])] ?? { stdout: '' };
      // The harness writes "\n" before the result marker so user output without a newline stays separate.
      t.stdout = t.stdout.replace(/\n$/, '');
      t.result = JSON.parse(res[2]);
      out[Number(res[1])] = t;
    }
  }
  return out;
}

const EPS = 1e-6;

function equalValue(t: CppType, a: unknown, b: unknown): boolean {
  if (t.kind === 'double') {
    if (typeof a !== 'number' || typeof b !== 'number') return false;
    return Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));
  }
  if (t.kind === 'vector') {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((x, i) => equalValue(t.of, x, b[i]));
  }
  return a === b;
}

/** The type the harness prints for a problem: the return type, or the output parameter's type for void. */
export function resultType({ signature, output }: HarnessOptions): CppType {
  if (signature.returns !== 'void') return parseCppType(signature.returns);
  const p = signature.params.find((x) => x.name === output);
  if (!p) throw new Error('returns: void needs compare.output naming one of the parameters');
  return parseCppType(p.type);
}

/** Compares an actual result with the expected value. `unordered` ignores the order of the top-level list. */
export function resultsEqual(type: CppType, expected: unknown, actual: unknown, mode: 'exact' | 'unordered'): boolean {
  if (mode === 'unordered' && type.kind === 'vector' && Array.isArray(expected) && Array.isArray(actual)) {
    const key = (v: unknown) => JSON.stringify(v);
    const sort = (xs: unknown[]) => [...xs].sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0));
    return equalValue(type, sort(expected), sort(actual));
  }
  return equalValue(type, expected, actual);
}
