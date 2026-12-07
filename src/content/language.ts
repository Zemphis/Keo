// The programming languages lessons and problems come in, and how a problem's signature (written in the small C++
// type language of cppTypes.ts) reads in Python. Shared by the content build, the harnesses and the app, so it
// stays free of runtime imports other than cppTypes (Node runs it with type stripping).
import { parseCppType, type CppType } from './cppTypes.ts';

export const LANGUAGES = ['cpp', 'python'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'cpp';

export const LANGUAGE_LABEL: Record<Language, string> = { cpp: 'C++', python: 'Python' };
/** The version shown in the workspace toolbar. */
export const LANGUAGE_VERSION_LABEL: Record<Language, string> = { cpp: 'C++20', python: 'Python 3.14' };

export function isLanguage(v: unknown): v is Language {
  return v === 'cpp' || v === 'python';
}

/**
 * Python runs ~10–50× slower than C++ (and Pyodide a little slower than CPython), so a problem's Python time limit
 * is its C++ limit times this, unless problem.yaml sets `python.timeLimitMs`.
 */
export const PYTHON_TIME_FACTOR = 3;
export const PYTHON_MAX_TIME_LIMIT_MS = 30_000;

export function pythonTimeLimit(cppLimitMs: number, override?: number): number {
  return override ?? Math.min(PYTHON_MAX_TIME_LIMIT_MS, cppLimitMs * PYTHON_TIME_FACTOR);
}

/** `twoSum` → `two_sum`, `maxXOR` → `max_xor`, `k` → `k`. Already snake_case names are kept. */
export function snakeCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

/** Python's spelling of a signature type, as type hints: `list[list[int]]`. */
export function pythonTypeSpelling(t: CppType): string {
  switch (t.kind) {
    case 'int':
    case 'long long':
      return 'int';
    case 'double':
      return 'float';
    case 'bool':
      return 'bool';
    case 'char':
    case 'string':
      return 'str';
    case 'vector':
      return `list[${pythonTypeSpelling(t.of)}]`;
  }
}

/**
 * How the Python harness converts a value of this type: `d` (float), `v…` (a list of …), or `x` for anything that
 * JSON already decodes as the right Python type (ints, bools, strings).
 */
export function pythonKind(t: CppType): string {
  if (t.kind === 'double') return 'd';
  if (t.kind === 'vector') return `v${pythonKind(t.of)}`;
  return 'x';
}

/** Python keywords (and the soft keywords that can't name a parameter cleanly). A name that is one gets a trailing underscore. */
const PY_KEYWORDS = new Set(
  'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(
    ' ',
  ),
);

/** A C++ name as a Python name: snake_case, with `_` added to keywords (`from` → `from_`). */
export function pythonName(name: string): string {
  const snake = snakeCase(name);
  return PY_KEYWORDS.has(snake) ? `${snake}_` : snake;
}

export interface SignatureLike {
  function: string;
  returns: string;
  params: { name: string; type: string }[];
}

export interface PythonSignature {
  function: string;
  params: { name: string; type: string }[];
  /** null for in-place problems (`returns: void`). */
  returns: string | null;
}

/** The function a problem's Python tests call: snake_case names (or problem.yaml's `python.function`). */
export function pythonSignature(sig: SignatureLike, functionOverride?: string): PythonSignature {
  return {
    function: functionOverride ?? pythonName(sig.function),
    params: sig.params.map((p) => ({ name: pythonName(p.name), type: pythonTypeSpelling(parseCppType(p.type)) })),
    returns: sig.returns === 'void' ? null : pythonTypeSpelling(parseCppType(sig.returns)),
  };
}

/** `def two_sum(nums: list[int], target: int) -> list[int]` */
export function formatPythonSignature(sig: PythonSignature): string {
  const params = sig.params.map((p) => `${p.name}: ${p.type}`).join(', ');
  return `def ${sig.function}(${params}) -> ${sig.returns ?? 'None'}`;
}

/** Python variant files a C++ lesson may add next to its own (paths inside the lesson folder). */
export const PYTHON_VARIANT_FILES = [
  'notes.python.md',
  'drills.python.yaml',
  'cards.python.yaml',
  'problem/starter.py',
  'problem/solution.py',
  'problem/python.yaml',
  'problem/statement.python.md',
  'problem/editorial.python.md',
] as const;
