---
id: cpp-compiling-errors
version: 1
---

# Compiling and reading errors

Before C++ code runs, a compiler turns it into machine code, and it's strict about what it accepts. Knowing what each stage does,
how to read its messages, and how to hunt down a wrong answer saves more time than any single algorithm.

## From source to program

1. **Preprocessing**: `#include <vector>` pastes in the declarations of the vector library, so your file knows what
   `std::vector` is.
2. **Compiling**: each source file is checked (syntax, types, names) and translated into machine code.
3. **Linking**: the compiled pieces and libraries are joined into one program. A function that was declared but never defined
   fails here ("undefined reference" / "unresolved symbol").

In Keo, pressing Run does all of this in the browser, then runs your function against the tests.

## Three kinds of failure

| Kind              | When                                             | Example                                                  |
| ----------------- | ------------------------------------------------ | -------------------------------------------------------- |
| **Compile error** | Before running; nothing runs                     | Missing `;`, unknown name, wrong type                    |
| **Runtime error** | While running; the program crashes or misbehaves | Index past the end, division by zero, endless recursion  |
| **Wrong answer**  | Runs to the end, but the output is wrong         | An off-by-one loop, integer division, a missed edge case |

The compiler catches only the first kind. The other two need tests and reasoning.

## Reading a compiler error

```text
solution.cpp:7:15: error: use of undeclared identifier 'totl'; did you mean 'total'?
    7 |     return totl;
      |            ^~~~
```

- `solution.cpp:7:15` is the **file, line and column**. Go there first.
- Read the **first** error. One mistake (a missing brace) can cause a cascade of later errors that disappear once it's fixed.
- The caret (`^`) points at the exact spot.

Common messages and their usual causes:

| Message (paraphrased)                     | Usual cause                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| expected ';'                              | A missing semicolon on that line or the line above                           |
| use of undeclared identifier              | A typo, a variable used outside its scope, or a missing `#include` / `std::` |
| no matching function for call             | Wrong number or types of arguments                                           |
| cannot convert / no viable conversion     | Assigning a value of the wrong type (a string to an int)                     |
| expected '}' at end of input              | An unclosed brace somewhere above                                            |
| non-void function does not return a value | A path through the function with no `return`                                 |

## Undefined behaviour

Some mistakes compile and run but break C++'s rules, so the result is **undefined**: the program may work, print nonsense, or
crash, and may behave differently on another machine or after an unrelated change.

- Reading `v[i]` with `i` outside `0..size()-1`.
- Using a variable before giving it a value (`int sum; sum += x;`).
- Signed integer overflow.
- Using a reference or pointer to something that no longer exists.

Always initialise variables, check index ranges, and choose `long long` when sums can grow large.

## Finding a wrong answer

1. Run the **smallest failing example** by hand, line by line. Most bugs show up within a few steps.
2. Add **prints**: the values of key variables each loop iteration (remove them afterwards).
3. Test **edge cases** deliberately: empty input, one element, all equal, the largest values (overflow), negative numbers.
4. Check the usual suspects: `<` vs `<=`, integer division, `=` vs `==`, a variable reset in the wrong place, a missing
   `return`.
5. Compare against a **brute-force** version on small random inputs when the clever version is hard to trace.

> [!question]- The compiler reports 30 errors. Where should you start?
> At the first one. Later errors are often caused by it and vanish once it's fixed.

## Key takeaways

- Preprocess (#include), compile (check and translate), link (join pieces).
- Compile errors stop the build; runtime errors crash; wrong answers need tests.
- Read the first error, at its file:line:column, and match it to the usual causes.
- Undefined behaviour (bad indexes, uninitialised variables, overflow) can look fine and fail later.
- Debug wrong answers with tiny hand traces, prints, edge cases and brute-force comparisons.
