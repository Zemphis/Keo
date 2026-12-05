import { describe, expect, it } from 'vitest';
import { parseDiagnostics } from './diagnostics';

// Samples captured from the real toolchain (clang 22, wasm32-wasi) compiling buildCppHarness output.
const USER_ERRORS = `solution.cpp:2:3: error: use of undeclared identifier 'oops'
    2 |   oops;
      |   ^~~~
solution.cpp:3:7: error: cannot initialize a variable of type 'int' with an lvalue of type 'const char[2]'
    3 |   int x = "s";
      |       ^   ~~~
solution.cpp:5:7: warning: unused variable 'y' [-Wunused-variable]
    5 |   int y;
      |       ^
2 errors generated.
`;

const HARNESS_ERROR = `harness.cpp:123:22: error: use of undeclared identifier 'f'
  123 |     int keo_result = f(keo_a_v);
      |                      ^
1 error generated.
`;

const LIBRARY_ERROR = `In file included from main.cpp:1:
In file included from /stl.h:1:
/usr/include/c++/v1/__algorithm/make_heap.h:37:31: error: invalid operands to binary expression ('It' and 'It')
   37 |   const __diff_t __n = __last - __first;
      |                        ~~~~~~ ^ ~~~~~~~
/usr/include/c++/v1/__algorithm/sort.h:951:8: note: in instantiation of function template specialization 'std::sort<It, std::__less<void, void>>' requested here
  951 |   std::sort(__first, __last, __less<>());
      |        ^
solution.cpp:2:15: note: in instantiation of function template specialization 'std::sort<It>' requested here
    2 |   set<int> s; sort(s.begin(), s.end());
      |               ^
1 error generated.
`;

describe('parseDiagnostics', () => {
  it('reads errors and warnings in the learner code, errors first', () => {
    const d = parseDiagnostics(USER_ERRORS);
    expect(d.map((x) => [x.severity, x.line, x.column])).toEqual([
      ['error', 2, 3],
      ['error', 3, 7],
      ['warning', 5, 7],
    ]);
    expect(d[0].message).toBe("use of undeclared identifier 'oops'");
    expect(d[0].text).toContain('2 |   oops;');
    expect(d[0].text).not.toContain('int x');
  });

  it('flags errors in the generated harness', () => {
    const [d] = parseDiagnostics(HARNESS_ERROR);
    expect(d).toMatchObject({ inHarness: true, line: null, severity: 'error' });
  });

  it("moves library template errors to the learner's line that caused them", () => {
    const [d] = parseDiagnostics(LIBRARY_ERROR);
    expect(d).toMatchObject({ viaLibrary: true, line: 2, column: 15, severity: 'error' });
    expect(d.text).toMatch(/^In file included from main\.cpp:1:/);
  });

  it("reports a '{' that is never closed instead of the harness errors it causes", () => {
    const out = `harness.cpp:1:17: error: namespaces can only be defined in global or namespace scope
    1 | namespace keo_h {
      |                 ^
harness.cpp:114:12: error: function definition is not allowed here
  114 | int main() {
      |            ^
harness.cpp:131:2: error: expected '}'
  131 | }
      |  ^
solution.cpp:1:54: note: to match this '{'
    1 | int f(int x) { return 2;
      |              ^
3 errors generated.
`;
    const d = parseDiagnostics(out);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({
      inHarness: false,
      line: 1,
      column: 54,
      message: expect.stringContaining('never closed'),
    });
  });

  it('points harness errors at a note in the learner code when there is one', () => {
    const out = `harness.cpp:120:22: error: no matching function for call to 'f'
  120 |     int keo_result = f(keo_a_x);
      |                      ^
solution.cpp:1:5: note: candidate function not viable: requires 2 arguments, but 1 was provided
    1 | int f(int x, int y) { return 0; }
      |     ^
1 error generated.
`;
    expect(parseDiagnostics(out)[0]).toMatchObject({ inHarness: true, line: 1, column: 5 });
  });

  it('returns nothing for empty output', () => {
    expect(parseDiagnostics('')).toEqual([]);
  });
});
