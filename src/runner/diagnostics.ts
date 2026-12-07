// Turns clang's text diagnostics into structured ones that point at the learner's own code.
//
// The harness compiles the learner's code as "solution.cpp" (see buildCppHarness's #line), the generated main() as
// "harness.cpp", and the STL lives in library headers. An error inside a library template is moved to the
// learner's line that instantiated it (clang's "in instantiation of ... requested here" note), so the editor can
// underline the line the learner wrote.
import type { Language } from '../content/language.ts';

export type Severity = 'error' | 'warning';

export interface Diagnostic {
  severity: Severity;
  message: string;
  /** Where in the learner's code (1-based), or null when it can't be tied to a line of theirs. */
  line: number | null;
  column: number | null;
  /** The error is in the generated test harness: usually a changed function name or parameter list. */
  inHarness: boolean;
  /** The error was reported inside a library header; `line` is the learner's line that led to it. */
  viaLibrary: boolean;
  /** The diagnostic's full text as clang printed it (with notes and source excerpts). */
  text: string;
}

const HEAD = /^(.+?):(\d+):(\d+): (fatal error|error|warning|note): (.*)$/;
/** The learner's file(s) and the generated harness, per language (Python reports syntax errors the same way). */
const FILES: Record<Language, { user: readonly string[]; harness: string }> = {
  cpp: { user: ['solution.cpp'], harness: 'harness.cpp' },
  python: { user: ['solution.py', 'main.py'], harness: 'harness.py' },
};

interface Block {
  file: string;
  line: number;
  column: number;
  severity: string;
  message: string;
  lines: string[];
}

/** Parses clang output into diagnostics, errors before warnings, each in the order clang printed it. */
export function parseDiagnostics(output: string, language: Language = 'cpp'): Diagnostic[] {
  const isUser = (file: string) => FILES[language].user.includes(file);
  const HARNESS_FILE = FILES[language].harness;
  const blocks: Block[] = [];
  let current: Block | null = null;
  // "In file included from ..." lines come before the diagnostic they belong to.
  let preamble: string[] = [];
  for (const raw of output.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const m = HEAD.exec(line);
    if (m && m[4] !== 'note') {
      current = {
        file: m[1],
        line: Number(m[2]),
        column: Number(m[3]),
        severity: m[4],
        message: m[5],
        lines: [...preamble, line],
      };
      preamble = [];
      blocks.push(current);
    } else if (/^In file included from /.test(line)) {
      preamble.push(line);
    } else if (/^\d+ (errors?|warnings?)( and \d+ (errors?|warnings?))? generated\.$/.test(line)) {
      current = null;
    } else if (current) {
      current.lines.push(line);
    }
  }

  const userNote = (b: Block, re: RegExp) =>
    b.lines.map((l) => HEAD.exec(l)).find((m) => m && isUser(m[1]) && m[4] === 'note' && re.test(m[5]));

  // A '{' in the learner's code that is never closed swallows the harness that follows it, which then reports a
  // cascade of confusing errors. Report the unclosed brace instead.
  for (const b of blocks) {
    const open = b.message === "expected '}'" ? userNote(b, /to match this '\{'/) : undefined;
    if (!open) continue;
    const own = blocks.filter((x) => isUser(x.file) && x.severity !== 'warning');
    const unclosed: Diagnostic = {
      severity: 'error',
      message: "this '{' is never closed: add the missing '}'",
      line: Number(open[2]),
      column: Number(open[3]),
      inHarness: false,
      viaLibrary: false,
      text: b.lines.join('\n').trimEnd(),
    };
    return [...own.map((x) => toDiagnostic(x)), unclosed];
  }

  const out: Diagnostic[] = blocks.map((b) => toDiagnostic(b));
  return [...out.filter((d) => d.severity === 'error'), ...out.filter((d) => d.severity === 'warning')];

  function toDiagnostic(b: Block): Diagnostic {
    const severity: Severity = b.severity === 'warning' ? 'warning' : 'error';
    const text = b.lines.join('\n').trimEnd();
    if (isUser(b.file))
      return {
        severity,
        message: b.message,
        line: b.line,
        column: b.column,
        inHarness: false,
        viaLibrary: false,
        text,
      };
    if (b.file === HARNESS_FILE) {
      // A note may point into the learner's code (e.g. "candidate function not viable" at their definition).
      const note = userNote(b, /./);
      return {
        severity,
        message: b.message,
        line: note ? Number(note[2]) : null,
        column: note ? Number(note[3]) : null,
        inHarness: true,
        viaLibrary: false,
        text,
      };
    }
    // Inside a library header: find the learner's line that instantiated the template.
    const note = userNote(b, /requested here|required from/);
    return {
      severity,
      message: b.message,
      line: note ? Number(note[2]) : null,
      column: note ? Number(note[3]) : null,
      inHarness: false,
      viaLibrary: true,
      text,
    };
  }
}
