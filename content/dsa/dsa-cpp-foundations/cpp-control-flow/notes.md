---
id: cpp-control-flow
version: 1
---

# Control flow and functions

Programs make decisions and repeat work. This lesson covers `if`, loops and functions: the building blocks of every solution
you'll write.

## Decisions: if and else

```cpp
if (temp > 30) {
    std::cout << "hot\n";
} else if (temp > 15) {
    std::cout << "mild\n";
} else {
    std::cout << "cold\n";
}
```

Comparison operators: `==` (equal: two signs), `!=`, `<`, `<=`, `>`, `>=`. Writing `if (x = 5)` **assigns** 5 and is always true:
a classic slip.

Logical operators combine conditions: `&&` (and), `||` (or), `!` (not). They **short-circuit**: in `a && b`, if `a` is false then
`b` isn't evaluated. That makes guards safe:

```cpp
if (i < (int)v.size() && v[i] > 0) { ... }   // v[i] is only read when i is in range
```

## Loops

A `for` loop when you know how many times to repeat:

```cpp
for (int i = 0; i < n; i++) {   // start; keep going while true; step
    total += i;
}
```

A `while` loop when you repeat until something changes:

```cpp
int digits = 0;
while (x > 0) {     // strip digits until none are left
    x /= 10;
    digits++;
}
```

- `break` leaves the loop immediately.
- `continue` skips to the next iteration.
- Loops can nest: an outer loop over rows and an inner loop over columns.

Off-by-one errors are the most common loop bug. `i < n` runs `n` times (0 to n − 1); `i <= n` runs `n + 1` times.

## Functions

A function packages work under a name, takes **parameters** and **returns** a value:

```cpp
int digitSum(int x) {
    int sum = 0;
    while (x > 0) {
        sum += x % 10;   // last digit
        x /= 10;         // drop it
    }
    return sum;
}

int main() {
    std::cout << digitSum(482) << "\n";   // 14
}
```

- The return type (`int`) comes first; `void` means the function returns nothing.
- A function must be declared before it's used (define helpers above the function that calls them).

## Pass by value and by reference

By default, parameters are **copies**: changing them inside the function doesn't affect the caller.

```cpp
void tryToDouble(int x) { x *= 2; }   // changes the copy only
void reallyDouble(int& x) { x *= 2; } // & makes x refer to the caller's variable
```

For big objects like vectors and strings that you only read, use `const std::vector<int>& v`: no copy, and no accidental change.
That's why Keo's problem signatures take `const vector<int>&`.

## Scope

A variable exists from its declaration to the end of the `{ }` block containing it. A loop variable declared in `for (int i ...)`
disappears after the loop. Variables inside a function are separate from same-named variables elsewhere.

> [!question]- How many times does for (int i = 1; i <= 10; i += 3) run?
> 4 times: i is 1, 4, 7 and 10.

## Key takeaways

- if / else if / else for decisions; == compares, = assigns.
- && and || short-circuit, which makes bounds checks before indexing safe.
- for loops for counted repetition, while loops for "until"; break and continue control them.
- Functions take parameters and return values; parameters are copies unless declared with &.
- Pass large read-only objects as const references.
