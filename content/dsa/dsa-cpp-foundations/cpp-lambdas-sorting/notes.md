---
id: cpp-lambdas-sorting
version: 1
---

# Lambdas, auto and sorting

Modern C++ lets you write short, readable code with `auto`, range-for and **lambdas** (small unnamed functions written right where
they're used). Their most common job in interview code is telling `std::sort` how to order things.

## auto

`auto` asks the compiler to work out a variable's type from its initial value:

```cpp
auto count = 0;                    // int
auto total = 0LL;                  // long long
auto name = std::string("ana");    // std::string
auto it = scores.begin();          // whatever long iterator type that is
```

Use it when the type is obvious or long. Watch literals: `auto x = 0;` is an `int` even if you'll add large values later.

In range-for loops:

```cpp
for (const auto& word : words) { ... }   // read without copying
for (auto& x : values) x *= 2;           // modify in place
```

## Structured bindings

Unpack a pair or a struct into named variables:

```cpp
std::map<std::string, int> stock = {{"pear", 4}, {"fig", 2}};
for (const auto& [item, qty] : stock) std::cout << item << ": " << qty << "\n";
```

## Lambdas

```cpp
auto square = [](int x) { return x * x; };
std::cout << square(6);   // 36
```

- `[ ]` is the **capture list**: which outside variables the lambda can use.
- `( )` holds parameters, `{ }` the body. The return type is usually deduced.

Captures:

| Capture             | Meaning                                                                       |
| ------------------- | ----------------------------------------------------------------------------- |
| `[]`                | Uses no outside variables                                                     |
| `[limit]` or `[=]`  | Copies of the named (or all used) variables, taken when the lambda is created |
| `[&total]` or `[&]` | References to them: the lambda sees and can change the originals              |

```cpp
int limit = 50, over = 0;
auto check = [limit, &over](int x) { if (x > limit) over++; };
check(70); check(20); check(90);   // over is now 2
```

## Sorting with a comparator

`std::sort(v.begin(), v.end())` sorts ascending using `<`. To sort differently, pass a comparator: a function that returns `true`
when its first argument should come **before** the second.

```cpp
#include <algorithm>

std::sort(v.begin(), v.end(), [](int a, int b) { return a > b; });   // descending
```

Sorting by several keys: compare the first key; only if it ties, compare the next.

```cpp
struct Player { std::string name; int score; };

std::sort(players.begin(), players.end(), [](const Player& a, const Player& b) {
    if (a.score != b.score) return a.score > b.score;   // higher score first
    return a.name < b.name;                              // ties: alphabetical
});
```

The comparator must be a **strict** ordering: return `false` for equal elements. Writing `<=` or `>=` breaks this, and `std::sort`
may misbehave or even crash.

When the items to sort live in separate parallel vectors (names in one, scores in another), sort a vector of **indexes**, or
combine them into a vector of structs or pairs first.

## Other algorithms that take lambdas

```cpp
int evens = std::count_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; });
auto best = std::max_element(v.begin(), v.end());   // iterator to the largest; *best is the value
bool anyNegative = std::any_of(v.begin(), v.end(), [](int x) { return x < 0; });
```

> [!question]- Which comparator sorts strings by length, shortest first, and alphabetically for equal lengths?
> `[](const std::string& a, const std::string& b) { if (a.size() != b.size()) return a.size() < b.size(); return a < b; }`

## Key takeaways

- auto deduces types; const auto& reads without copying in range-for; structured bindings unpack pairs.
- A lambda has captures in `[ ]`, parameters in `( )` and a body in `{ }`; `[=]` copies, `[&]` refers to outside variables.
- std::sort takes a comparator returning true when a should come before b.
- Multi-key sorts compare the first key and fall through to the next only on a tie; never use <= in a comparator.
- count_if, max_element and any_of take lambdas too.
