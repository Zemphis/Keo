// `_keo`, a small Python module installed into Pyodide before any learner code runs. The browser worker and the
// content checker (Node) both use it, so a program behaves the same in both.
//
// - `run(src, stdin, recursion_limit)` runs a whole program and returns (status, text): status is 'ok',
//   'compile_error' (text: diagnostics as "file:line:col: error: message" plus an excerpt, the format
//   runner/diagnostics.ts parses) or 'runtime_error' (text: a traceback trimmed to the learner's own frames).
// - `compile_user` and `run_tests` are what generated problem harnesses (pyHarness.ts) call.

/** Bump when this module changes, so cached content-check results are invalidated. */
export const PY_SUPPORT_VERSION = 1;

/** The learner's file in a plain program (predict-output drills, scratch runs) and in a problem harness. */
export const PY_MAIN_FILE = 'main.py';
export const PY_USER_FILE = 'solution.py';
export const PY_HARNESS_FILE = 'harness.py';
/** First line of every generated harness, so `run` names it harness.py rather than main.py. */
export const PY_HARNESS_TAG = '# keo-harness';

export const DEFAULT_RECURSION_LIMIT = 100_000;

export const PY_SUPPORT = String.raw`
import builtins, io, json, linecache, math, sys, traceback

class CompileError(Exception):
    """The learner's code can't run at all: a syntax error, or the function the tests call is missing."""

USER_FILES = ('main.py', 'solution.py')

def _syntax(e):
    name = e.filename if e.filename in USER_FILES else 'solution.py'
    line = e.lineno or 1
    col = e.offset or 1
    out = f"{name}:{line}:{col}: error: {type(e).__name__}: {e.msg}"
    if e.text:
        text = e.text.rstrip('\n')
        out += "\n" + text + "\n" + " " * max(col - 1, 0) + "^"
    return out

def compile_user(src, filename):
    # So tracebacks can quote the learner's lines.
    linecache.cache[filename] = (len(src), None, src.splitlines(True), filename)
    try:
        return compile(src, filename, 'exec', dont_inherit=True)
    except SyntaxError as e:
        raise CompileError(_syntax(e)) from None
    except ValueError as e:  # e.g. null bytes in the source
        raise CompileError(f"{filename}:1:1: error: {e}") from None

def format_exc(e):
    """A traceback with only the learner's frames (not the harness, Pyodide or the standard library)."""
    te = traceback.TracebackException.from_exception(e, capture_locals=False)
    te.__cause__ = None
    te.__context__ = None
    te.stack = traceback.StackSummary.from_list([f for f in te.stack if f.filename in USER_FILES])
    return ''.join(te.format())

def _flush():
    for s in (sys.stdout, sys.stderr):
        try:
            s.flush()
        except Exception:
            pass

def run(src, stdin, recursion_limit):
    """Runs a whole program. Returns [status, text]."""
    filename = 'harness.py' if src.startswith('# keo-harness') else 'main.py'
    old_stdin, old_limit = sys.stdin, sys.getrecursionlimit()
    sys.stdin = io.StringIO(stdin)
    sys.setrecursionlimit(recursion_limit)
    try:
        code = compile_user(src, filename)
        exec(code, {'__name__': '__main__', '__builtins__': builtins})
        return ['ok', '']
    except CompileError as e:
        return ['compile_error', str(e.args[0])]
    except SystemExit as e:
        if e.code is None or e.code == 0:
            return ['ok', '']
        return ['runtime_error', f"SystemExit: {e.code}\n"]
    except BaseException as e:
        return ['runtime_error', format_exc(e)]
    finally:
        _flush()
        sys.stdin = old_stdin
        sys.setrecursionlimit(old_limit)

def _conv(v, kind):
    if kind == 'x' or v is None:
        return v
    if kind == 'd':
        return float(v)
    return [_conv(x, kind[1:]) for x in v]

class _Opaque:
    def __init__(self, text):
        self.text = text

def _plain(v):
    if v is None or isinstance(v, (bool, int, str)):
        return v
    if isinstance(v, float):
        return v if math.isfinite(v) else None
    if isinstance(v, (list, tuple, set, frozenset, range)):
        return [_plain(x) for x in v]
    if isinstance(v, (dict, bytes, bytearray)):
        return _Opaque(repr(v))
    if hasattr(v, '__iter__'):
        return [_plain(x) for x in v]
    return _Opaque(repr(v))

def _default(o):
    if isinstance(o, _Opaque):
        return o.text
    raise TypeError(type(o).__name__)

def dump(v):
    """The JSON the harness reports for a returned value. Anything JSON can't hold is shown as its repr."""
    return json.dumps(_plain(v), default=_default, separators=(',', ':'), allow_nan=False)

def run_tests(ns, fn_name, params, kinds, out_index):
    fn = ns.get(fn_name)
    if not callable(fn):
        sig = f"{fn_name}({', '.join(params)})"
        raise CompileError(
            f"harness.py:1:1: error: the tests call {sig}, but solution.py doesn't define it. "
            f"Keep the starter's function name."
        )
    lines = sys.stdin.read().split('\n')
    out = sys.stdout
    for i in range(int(lines[0])):
        args = [_conv(a, k) for a, k in zip(json.loads(lines[i + 1]), kinds)]
        out.write(f"\x1eKEO:BEGIN {i}\n")
        out.flush()
        result = fn(*args)
        if out_index >= 0 and result is None:
            result = args[out_index]
        out.write(f"\n\x1eKEO:RESULT {i} {dump(result)}\n")
        out.flush()
`;

/** Python that installs PY_SUPPORT as the importable module `_keo`. Run once after Pyodide loads. */
export const INSTALL_PY_SUPPORT = `
import sys, types
_m = types.ModuleType('_keo')
exec(compile(${JSON.stringify(PY_SUPPORT)}, '_keo.py', 'exec'), _m.__dict__)
sys.modules['_keo'] = _m
del _m, types
`;
