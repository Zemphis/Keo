// The small C++ type language that problem signatures use, shared by the content build (to type-check test
// values) and the harness generator (to read inputs and print results). Kept free of imports so Node can run it
// directly with type stripping.

export type CppType =
  | { kind: 'int' }
  | { kind: 'long long' }
  | { kind: 'double' }
  | { kind: 'bool' }
  | { kind: 'char' }
  | { kind: 'string' }
  | { kind: 'vector'; of: CppType };

const SCALARS = ['int', 'long long', 'double', 'bool', 'char', 'string'] as const;

/** Parses `int`, `long long`, `double`, `bool`, `char`, `string` and `vector<T>` (nesting allowed). */
export function parseCppType(text: string): CppType {
  const s = text.replace(/\s+/g, ' ').trim();
  const scalar = SCALARS.find((k) => k === s);
  if (scalar) return { kind: scalar } as CppType;
  const m = /^vector ?< ?(.+?) ?>$/.exec(s);
  if (m) return { kind: 'vector', of: parseCppType(m[1]) };
  throw new Error(`unsupported type "${text}" (use int, long long, double, bool, char, string or vector<T>)`);
}

/** Canonical C++ spelling, e.g. `std::vector<std::vector<int>>`. */
export function cppSpelling(t: CppType): string {
  switch (t.kind) {
    case 'string':
      return 'std::string';
    case 'vector':
      return `std::vector<${cppSpelling(t.of)}>`;
    default:
      return t.kind;
  }
}

const INT32 = [-(2 ** 31), 2 ** 31 - 1] as const;

/** Returns null when `value` (parsed from YAML/JSON) fits type `t`, else a short reason. */
export function checkValue(t: CppType, value: unknown, path = 'value'): string | null {
  switch (t.kind) {
    case 'int':
      if (!Number.isInteger(value)) return `${path} must be an integer`;
      if ((value as number) < INT32[0] || (value as number) > INT32[1]) return `${path} is outside the int range`;
      return null;
    case 'long long':
      return Number.isSafeInteger(value) ? null : `${path} must be an integer within ±2^53`;
    case 'double':
      return typeof value === 'number' && Number.isFinite(value) ? null : `${path} must be a finite number`;
    case 'bool':
      return typeof value === 'boolean' ? null : `${path} must be true or false`;
    case 'char':
      return typeof value === 'string' && value.length === 1 && value.charCodeAt(0) < 128
        ? null
        : `${path} must be a one-character ASCII string`;
    case 'string':
      return typeof value === 'string' ? null : `${path} must be a string`;
    case 'vector': {
      if (!Array.isArray(value)) return `${path} must be a list`;
      for (let i = 0; i < value.length; i++) {
        const err = checkValue(t.of, value[i], `${path}[${i}]`);
        if (err) return err;
      }
      return null;
    }
  }
}

/** True when the type contains a double anywhere, so comparisons need a tolerance. */
export function hasDouble(t: CppType): boolean {
  return t.kind === 'double' || (t.kind === 'vector' && hasDouble(t.of));
}
