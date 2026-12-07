// Wraps a user's C++ function in a generated main() that reads test inputs from stdin, calls the function once
// per test and prints each result. Used by the content checker now and by the problem workspace (Phase 6).
//
// The protocol (markers, input encoding, grading) is shared with the other languages: see protocol.ts.
import { cppSpelling, parseCppType } from '../../content/cppTypes.ts';
import type { HarnessOptions } from './protocol.ts';

export {
  encodeTestInput,
  parseHarnessOutput,
  resultsEqual,
  resultType,
  TEST_START_MARKER,
  type HarnessOptions,
  type HarnessTestOutput,
} from './protocol.ts';

/** Bump when the generated code changes, so cached check results are invalidated. */
export const HARNESS_VERSION = 1;

const PRELUDE = String.raw`#include <cctype>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>
using namespace std;
`;

const HELPERS = String.raw`namespace keo_h {
struct In {
  std::string s;
  std::size_t p = 0;
  [[noreturn]] void fail(const char* what) {
    std::fprintf(stderr, "keo harness: bad input (expected %s at offset %zu)\n", what, p);
    std::exit(3);
  }
  void ws() { while (p < s.size() && std::isspace((unsigned char)s[p])) ++p; }
  bool eat(char c) { ws(); if (p < s.size() && s[p] == c) { ++p; return true; } return false; }
  void need(char c) { if (!eat(c)) { char w[2] = {c, 0}; fail(w); } }
  long long integer() {
    ws();
    std::size_t q = p;
    if (p < s.size() && s[p] == '-') ++p;
    while (p < s.size() && std::isdigit((unsigned char)s[p])) ++p;
    if (q == p) fail("integer");
    return std::strtoll(s.c_str() + q, nullptr, 10);
  }
  double number() {
    ws();
    char* end = nullptr;
    double v = std::strtod(s.c_str() + p, &end);
    if (end == s.c_str() + p) fail("number");
    p = (std::size_t)(end - s.c_str());
    return v;
  }
  bool boolean() {
    ws();
    if (s.compare(p, 4, "true") == 0) { p += 4; return true; }
    if (s.compare(p, 5, "false") == 0) { p += 5; return false; }
    fail("true/false");
  }
  std::string str() {
    need('"');
    std::string out;
    while (p < s.size() && s[p] != '"') {
      char c = s[p++];
      if (c != '\\') { out += c; continue; }
      char e = s[p++];
      switch (e) {
        case 'n': out += '\n'; break;
        case 't': out += '\t'; break;
        case 'r': out += '\r'; break;
        case 'b': out += '\b'; break;
        case 'f': out += '\f'; break;
        case 'u': out += (char)std::strtol(s.substr(p, 4).c_str(), nullptr, 16); p += 4; break;
        default: out += e;
      }
    }
    need('"');
    return out;
  }
};

template <class T> struct R;
template <> struct R<int> { static int read(In& in) { return (int)in.integer(); } };
template <> struct R<long long> { static long long read(In& in) { return in.integer(); } };
template <> struct R<double> { static double read(In& in) { return in.number(); } };
template <> struct R<bool> { static bool read(In& in) { return in.boolean(); } };
template <> struct R<char> {
  static char read(In& in) { std::string t = in.str(); if (t.size() != 1) in.fail("one character"); return t[0]; }
};
template <> struct R<std::string> { static std::string read(In& in) { return in.str(); } };
template <class T> struct R<std::vector<T>> {
  static std::vector<T> read(In& in) {
    std::vector<T> v;
    in.need('[');
    if (in.eat(']')) return v;
    do v.push_back(R<T>::read(in)); while (in.eat(','));
    in.need(']');
    return v;
  }
};

inline void esc(std::string& o, const std::string& t) {
  o += '"';
  for (unsigned char c : t) {
    if (c == '"' || c == '\\') { o += '\\'; o += (char)c; }
    else if (c == '\n') o += "\\n";
    else if (c == '\t') o += "\\t";
    else if (c == '\r') o += "\\r";
    else if (c < 0x20) { char b[8]; std::snprintf(b, sizeof b, "\\u%04x", c); o += b; }
    else o += (char)c;
  }
  o += '"';
}
template <class T> struct W;
template <> struct W<int> { static void write(std::string& o, int v) { o += std::to_string(v); } };
template <> struct W<long long> { static void write(std::string& o, long long v) { o += std::to_string(v); } };
template <> struct W<double> {
  static void write(std::string& o, double v) {
    if (!std::isfinite(v)) { o += "null"; return; }
    char b[40];
    std::snprintf(b, sizeof b, "%.17g", v);
    o += b;
  }
};
template <> struct W<bool> { static void write(std::string& o, bool v) { o += v ? "true" : "false"; } };
template <> struct W<char> { static void write(std::string& o, char v) { esc(o, std::string(1, v)); } };
template <> struct W<std::string> { static void write(std::string& o, const std::string& v) { esc(o, v); } };
template <class T> struct W<std::vector<T>> {
  static void write(std::string& o, const std::vector<T>& v) {
    o += '[';
    for (std::size_t i = 0; i < v.size(); ++i) {
      if (i) o += ',';
      W<T>::write(o, v[i]);
    }
    o += ']';
  }
};
}  // namespace keo_h
`;

/**
 * Full C++ source: prelude, the user's code (with `#line` so diagnostics point at their own line numbers in
 * "solution.cpp"), then the generated main().
 */
export function buildCppHarness(userSource: string, { signature, output }: HarnessOptions): string {
  const params = signature.params.map((p) => ({ name: p.name, type: cppSpelling(parseCppType(p.type)) }));
  const isVoid = signature.returns === 'void';
  if (isVoid && !params.some((p) => p.name === output))
    throw new Error('returns: void needs compare.output naming one of the parameters');
  const resultType = isVoid
    ? params.find((p) => p.name === output)!.type
    : cppSpelling(parseCppType(signature.returns));

  const reads = params
    .map((p, i) => `${i ? "    in.need(',');\n" : ''}    ${p.type} keo_a_${p.name} = keo_h::R<${p.type}>::read(in);`)
    .join('\n');
  const args = params.map((p) => `keo_a_${p.name}`).join(', ');
  const call = isVoid
    ? `    ${signature.function}(${args});\n    const ${resultType}& keo_result = keo_a_${output};`
    : `    ${resultType} keo_result = ${signature.function}(${args});`;

  const main = `int main() {
  keo_h::In in;
  in.s.assign(std::istreambuf_iterator<char>(std::cin), std::istreambuf_iterator<char>());
  long long keo_n = in.integer();
  for (long long keo_i = 0; keo_i < keo_n; ++keo_i) {
    in.need('[');
${reads}
    in.need(']');
    std::cout << "\\x1e" "KEO:BEGIN " << keo_i << "\\n" << std::flush;
${call}
    std::string keo_out;
    keo_h::W<${resultType}>::write(keo_out, keo_result);
    std::cout << "\\n\\x1e" "KEO:RESULT " << keo_i << " " << keo_out << "\\n" << std::flush;
  }
  return 0;
}
`;
  return `${PRELUDE}#line 1 "solution.cpp"\n${userSource}\n#line 1 "harness.cpp"\n${HELPERS}\n${main}`;
}
