---
id: testing-your-code
version: 1
---

# Testing your solution

In most interviews you can't run your code, and even when you can, the interviewer is watching **how** you check it. "I
think it works" loses points; methodically finding (and properly fixing) a bug earns them. Testing is a skill with a
routine.

## 1. Read it like a reviewer

Before tracing anything, read the code line by line asking "is this what I meant?". Look for typos, wrong variable names,
a missing `return`, an operator that should be `<=` instead of `<`. This catches a surprising number of bugs quickly.

## 2. Check the hot spots

Bugs cluster in predictable places. Look at each deliberately:

- **Loop bounds**: off-by-one in `i < n` vs `i <= n`, empty loops, the last iteration.
- **Base cases** in recursion: do they return the right value, and are they reached?
- **Integer division**: `/` gives a float in Python; indices and counts need `//`.
- **Empty or tiny containers**: `a[0]`, `a[-1]`, `stack.pop()`, `max(a)` on empty input.
- **Mutation and aliasing**: changing a list while looping over it, `[[0] * m] * n`, a mutable default argument, or
  storing `path` instead of `path[:]`.
- **Initial values**: a running minimum starting at 0 instead of the first element or `float("inf")`.
- **Division and modulo**: division by zero; `//` and `%` round towards minus infinity for negatives.

## 3. Trace a small, non-trivial example

Pick an input big enough to exercise the main logic but small enough to trace (4 to 6 elements). Track variables in a
little table as you go. Use a **different** example from the one you designed the algorithm on, since your code may
accidentally fit that one.

## 4. Edge cases

Then the inputs most likely to break things:

| Case                    | Examples                                       |
| ----------------------- | ---------------------------------------------- |
| Empty / single element  | `[]`, `[5]`, `""`                              |
| All equal, all distinct | `[2, 2, 2]`                                    |
| Sorted, reverse sorted  | algorithms that assume randomness              |
| Negatives and zero      | sums, products, `%`                            |
| Extremes                | the largest $n$, $10^9$ values, deep recursion |
| No answer exists        | what is returned?                              |

You don't need to trace each fully; for many, reasoning "this loop doesn't run, so we return 0, which is correct" is
enough.

## 5. Fix bugs properly

When a trace goes wrong, stop and find the **cause** before changing anything. Random tweaks ("maybe `i - 1`?") often
fix the example and break something else, and interviewers notice. Explain the bug, fix it, and re-check the case that
failed plus one that previously worked.

> [!example] A subtle bug
>
> ```python
> def max_gap(a: list[int]) -> int:     # largest difference between neighbours
>     best = 0
>     for i in range(len(a)):
>         best = max(best, a[i + 1] - a[i])
>     return best
> ```
>
> The loop reads `a[i + 1]` when `i` is the last index: `IndexError`. The bound should be `range(len(a) - 1)`. Also, if
> every gap is negative (a decreasing array) the result is 0, which may or may not be intended; ask.

> [!tip] Say what you're doing
> "Now I'll check the edge cases: empty input returns 0 because the loop doesn't run…" shows a thorough tester even when
> no bug turns up.

## Key takeaways

- Read the code line by line as a reviewer before tracing.
- Check hot spots: loop bounds, base cases, `/` versus `//`, empty containers, mutation and aliasing, initial values,
  `%` with negatives.
- Trace a small but non-trivial example, different from the one you designed with.
- Run through edge cases: empty, single, all equal, sorted, negatives, extremes, no answer.
- Fix the cause of a bug, not the symptom, then re-test.
