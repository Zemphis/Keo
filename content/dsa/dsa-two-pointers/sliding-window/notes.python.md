---
id: sliding-window
version: 1
---

# Sliding window

A **window** is a contiguous range `a[l..r]` of an array or string. Many questions ask for the best window: the longest
substring without repeats, the largest sum of k consecutive values, the shortest stretch that contains something.
Checking every window is $O(n^2)$ (or worse). A sliding window moves the two ends forward only, and reuses work from
the previous window, for $O(n)$ total.

## Fixed-size windows

When the size `k` is given, slide the window one step at a time: the new element enters on the right and the oldest
leaves on the left.

```python
total, best = 0, None
for r in range(n):
    total += a[r]                      # enters
    if r >= k:
        total -= a[r - k]              # leaves
    if r >= k - 1:                     # window [r - k + 1, r] is full
        best = total if best is None else max(best, total)
```

## Variable-size windows

When the size is free, the window **expands** on the right every step and **shrinks** from the left only as much as
needed to satisfy a constraint:

```python
l = best = 0
for r in range(n):
    add(a[r])                    # expand
    while window_breaks_rule():  # shrink until the rule holds again
        remove(a[l])
        l += 1
    best = max(best, r - l + 1)
```

**The invariant**: after the `while` loop, `a[l..r]` satisfies the rule, and `l` is the smallest start that does for
this `r`. Recording `r - l + 1` then gives the longest valid window ending at `r`, and the overall maximum is the
answer.

**Why it is O(n)**: `r` moves forward $n$ times, and `l` moves forward at most $n$ times in total across all
iterations of the inner loop. Neither pointer ever moves back, so the total work is $O(n)$ even though there is a loop
inside a loop.

**When it is valid**: the rule must be one where shrinking a bad window eventually fixes it, and where a window that
is fine stays fine when you remove elements from its left. "At most K distinct values", "no value more than twice",
"sum at most S with non-negative numbers" all qualify.

## Tracking the window's contents

`add`, `remove` and the rule check should be $O(1)$. Common state:

- a running sum or count;
- a **count map** (a `dict`/`defaultdict(int)`/`Counter`, or a list `[0] * 26` for lowercase letters) of how often each value appears
  in the window;
- a counter of "how many values break the rule", updated only when a count crosses the limit.

```python
from collections import defaultdict

count = defaultdict(int)
l = best = 0
for r, ch in enumerate(s):
    count[ch] += 1
    while count[ch] > 1:          # only the new character can be repeated
        count[s[l]] -= 1
        l += 1
    best = max(best, r - l + 1)   # longest substring without repeats
```

> [!tip] Only the newcomer can break it
> In "no value more than k times", the window was valid before `a[r]` arrived, so the only count that can exceed the
> limit is `cnt[a[r]]`. The shrink condition only needs to check that one value.

> [!warning] Negative numbers
> With negative values, a sum-based window breaks: removing an element can make the sum bigger. Use prefix sums for
> those problems.

> [!question]- What is the longest substring of "abcab" without repeated characters?
> Length 3 ("abc", "bca" or "cab"). When the second 'a' arrives the window shrinks past the first 'a'.

## Key takeaways

- A window is a contiguous range; sliding it reuses work instead of rescanning.
- Fixed size: add `a[r]`, remove `a[r - k]`. Variable size: expand right, shrink left while the rule is broken.
- Both pointers only move forward, so the total work is $O(n)$.
- Keep a count map so adding, removing and checking the rule are $O(1)$.
- Use it when shrinking can always repair a broken window; switch to prefix sums when values can be negative.
