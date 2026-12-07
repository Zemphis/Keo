---
id: boundary-search
version: 1
---

# Finding a boundary

The most common binary search in practice isn't "is x present?" but "where does the data cross a threshold?": the first
version with a bug, the last day the stock was above a price, the first reading over a limit. These are boundary
searches. The two cases to handle carefully are "the condition is never true" and "it is always true".

## First true, last true

On monotonic data, a threshold condition is a block of `false` followed by a block of `true` (or the reverse). Two
standard searches find the edges:

```python
# First index with cond true (cond: false...false true...true). Returns n if never true.
def first_true(n, cond):
    lo, hi = 0, n
    while lo < hi:
        mid = (lo + hi) // 2
        if cond(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

For a condition that is `true...true false...false` (for example "level is still at least L" on **decreasing** data), the
**last** true index is "first false" minus one:

```python
first_false = first_true(n, lambda i: not cond(i))
last_true = first_false - 1             # -1 means "never true"
```

## The edge cases fall out naturally

Using a half-open range where `hi` starts at `n` means:

- if the condition is **never true**, `firstTrue` returns `n` (one past the end), so "not found" needs no special case;
- if it's **always true**, it returns `0`;
- for "last true", a result of `-1` means none qualify, and `n - 1` means all do.

Decide what the problem wants returned in those cases ("-1 if none") and translate at the end.

## Direction matters

Before coding, write down which way the data is ordered and which way the condition flips:

| Data       | Condition   | Shape        | Search for                  |
| ---------- | ----------- | ------------ | --------------------------- |
| increasing | `a[i] >= x` | false → true | first true                  |
| increasing | `a[i] <= x` | true → false | last true = first false − 1 |
| decreasing | `a[i] >= x` | true → false | last true                   |
| decreasing | `a[i] <= x` | false → true | first true                  |

Mixing these up is the usual source of off-by-one answers.

## The library

On **increasing** data, `bisect.bisect_left(a, x)` (first `>= x`) and `bisect.bisect_right(a, x)` (first `> x`) are these searches. On
decreasing data, negate through `key` (`bisect_left(a, -x, key=lambda v: -v)`), or reason with the table and write the loop yourself.

> [!question]- Levels [9, 7, 7, 4] (decreasing). What is the last index with level >= 7?
> Index 2. The first index with level < 7 is 3, so the last with level >= 7 is 3 − 1 = 2.

## Key takeaways

- Boundary searches find where a monotonic condition flips; most real binary searches are boundary searches.
- First true: `hi = mid` on true, `lo = mid + 1` on false, with `hi` starting at `n` ("never true" returns `n`).
- Last true = first false − 1; `-1` means none qualify.
- Write down the data's order and the condition's direction before coding.
