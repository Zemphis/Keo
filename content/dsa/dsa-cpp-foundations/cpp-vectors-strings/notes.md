---
id: cpp-vectors-strings
version: 1
---

# Vectors and strings hands-on

Almost every problem's input arrives as a `std::vector` or a `std::string`. This lesson is about using them fluently: creating,
filling, reading and building them. (How they work underneath comes later, in the DSA and C++ internals units.)

## Why vector instead of a plain array

A C-style array (`int a[100];`) has a fixed size chosen at compile time and doesn't know its own length. A `std::vector` grows
as needed, knows its size, and frees its memory automatically. Use `vector` by default.

```cpp
#include <vector>

std::vector<int> v;               // empty
std::vector<int> zeros(5);        // five 0s
std::vector<int> sevens(3, 7);    // 7 7 7
std::vector<int> primes = {2, 3, 5, 7};

v.push_back(10);                  // add to the end
v.push_back(20);
int first = v[0];                 // 10: indexes start at 0
int n = v.size();                 // 2
v.pop_back();                     // remove the last element
```

Indexing with `v[i]` doesn't check bounds: `v[5]` on a vector of size 2 is undefined behaviour (it may crash, or quietly read
garbage). Valid indexes are `0` to `v.size() - 1`.

## Looping over a vector

```cpp
for (int i = 0; i < (int)v.size(); i++) std::cout << v[i];   // when you need the index
for (int x : v) std::cout << x;                              // range-for: each element (a copy)
for (int& x : v) x *= 2;                                      // & to change elements in place
```

`v.size()` is unsigned; comparing it with a negative `int` gives surprising results, so cast it (`(int)v.size()`) when you mix
them.

## 2-D vectors

A grid is a vector of vectors:

```cpp
int rows = 3, cols = 4;
std::vector<std::vector<int>> grid(rows, std::vector<int>(cols, 0));
grid[1][2] = 5;                   // row 1, column 2
```

## Strings

`std::string` is a sequence of `char`s with string-friendly extras:

```cpp
#include <string>

std::string s = "keo";
s += '!';                         // "keo!"
s += " cat";                      // "keo! cat"
char c = s[0];                    // 'k'
int len = s.size();               // 8
std::string part = s.substr(5, 3);   // "cat": start at 5, take 3 characters
bool same = (s == "keo! cat");    // true: == compares contents
```

Strings compare alphabetically with `<` (`"apple" < "banana"`), which sorting relies on.

## Characters are small integers

Each `char` has a numeric code, and letters and digits are consecutive:

- `c - 'a'` gives a letter's position in the alphabet (0 for `'a'`): handy for counting letters in a `vector<int>(26)`.
- `c - '0'` turns a digit character into its value.
- `'a' + 2` is `'c'` (as a number; store it in a `char` to print it as a letter).

## Numbers and text

- `std::to_string(42)` gives `"42"`.
- `std::stoi("42")` gives `42` (`std::stoll` for `long long`).

## Building strings efficiently

Appending with `+=` is fast (amortised constant time per character). Writing `s = s + x` in a loop copies the whole string each
time, turning a linear loop into a quadratic one. Prefer `+=`.

> [!question]- What does s.substr(2, 3) return for s = "notebook"?
> "teb": three characters starting at index 2.

## Key takeaways

- Use std::vector by default: push_back, size, indexing from 0, range-for (with & to modify).
- v[i] doesn't check bounds; valid indexes are 0 to size() − 1.
- Grids are vector<vector<T>>, created with a size and a fill value.
- Strings support +=, ==, <, substr, size; chars are numbers (c - 'a', c - '0').
- Convert with to_string and stoi; build strings with += rather than s = s + x.
