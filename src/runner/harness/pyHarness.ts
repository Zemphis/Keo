// Wraps a learner's Python function in a generated program that reads the tests from stdin, calls the function
// once per test and prints each result, in the same protocol as the C++ harness (protocol.ts). The heavy lifting
// is in the `_keo` support module (runner/python/support.ts); this only fills in the problem's details.
//
// The learner's code is compiled as "solution.py", so syntax errors and tracebacks point at their own lines.
// In-place problems (`returns: void`): the function may mutate the output argument (and return None), or return
// the new value.
import { parseCppType } from '../../content/cppTypes.ts';
import { pythonKind, pythonSignature } from '../../content/language.ts';
import { PY_HARNESS_TAG, PY_USER_FILE } from '../python/support.ts';
import type { HarnessOptions } from './protocol.ts';

/** Bump when the generated code changes, so cached check results are invalidated. */
export const PY_HARNESS_VERSION = 1;

export interface PyHarnessOptions extends HarnessOptions {
  /** problem.yaml's `python.function`, when the snake_case name isn't wanted. */
  pyFunction?: string;
}

/** A Python string literal for `s` (JSON's string syntax is valid Python). */
const pyString = (s: string) => JSON.stringify(s);

export function buildPythonHarness(userSource: string, { signature, output, pyFunction }: PyHarnessOptions): string {
  const isVoid = signature.returns === 'void';
  const outIndex = isVoid ? signature.params.findIndex((p) => p.name === output) : -1;
  if (isVoid && outIndex < 0) throw new Error('returns: void needs compare.output naming one of the parameters');
  const py = pythonSignature(signature, pyFunction);
  const kinds = signature.params.map((p) => pythonKind(parseCppType(p.type)));
  return `${PY_HARNESS_TAG}
import _keo
_ns = {'__name__': 'solution', '__builtins__': __builtins__}
exec(_keo.compile_user(${pyString(userSource)}, ${pyString(PY_USER_FILE)}), _ns)
_keo.run_tests(_ns, ${pyString(py.function)}, ${JSON.stringify(py.params.map((p) => p.name))}, ${JSON.stringify(kinds)}, ${outIndex})
`;
}
