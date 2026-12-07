## Intuition

Because the level never rises, "level at least `min_level`" is true for an initial run of days and false afterwards. The
answer is the end of that run: one before the first day the level is too low.

## Algorithm

Binary search for the first day with `levels[day] < min_level` over the half-open range `[0, n)`:

- if `levels[mid] < min_level`, the first bad day is `mid` or earlier: `hi = mid`;
- otherwise it is after `mid`: `lo = mid + 1`.

Return `lo - 1`.

## Why it's correct

The condition "too low" is false...false true...true over the days, so the loop converges to the first true index, or `n`
if every day is safe. Every day before it is safe and it is not, so `lo - 1` is the last safe day. When day 0 is already
too low, `lo` is 0 and the answer is `-1`; an empty list also gives `-1`.

## Complexity

- Time: $O(\log n)$.
- Space: $O(1)$.

## Common mistakes

Searching with `<=` instead of `<`, which treats days exactly at the limit as unsafe (example 3 would return -1). Using
`bisect.bisect_left` directly on the decreasing data: it assumes increasing order.

```python
def last_safe_day(levels: list[int], min_level: int) -> int:
    # levels >= min_level holds for a prefix of days (non-increasing data). Find the first day it fails.
    lo, hi = 0, len(levels)
    while lo < hi:
        mid = (lo + hi) // 2
        if levels[mid] < min_level:  # too low: the boundary is at mid or earlier
            hi = mid
        else:
            lo = mid + 1
    return lo - 1  # the last safe day is just before the first unsafe one (-1 if none)
```
