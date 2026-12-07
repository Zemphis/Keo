## Intuition

The log is two increasing runs placed back to back. If we knew where the second run starts, each run would be sorted and
counting values below `x` would be two ordinary binary searches.

## Algorithm

1. **Rotation point.** Every value in the first run is greater than the last value of the array; every value in the
   second run is at most it. So `readings[i] <= readings[-1]` is false...false true...true; binary search the first true
   index `p`. (If the array isn't rotated, `p = 0`.)
2. **Count.** `bisect_left` on `readings[p..n)` gives how many values there are below `x`; the same on `readings[0..p)`.
   Add them.

## Why it's correct

The two runs partition the array and each is sorted, so `bisect_left` on each run counts exactly its values below `x`. The
predicate in step 1 is monotonic because the runs are increasing and the whole first run lies above the whole second run.

## Complexity

- Time: $O(\log n)$: three binary searches.
- Space: $O(1)$.

## Common mistakes

Comparing with `readings[0]` instead of the last element: for an unrotated array every element is at least `readings[0]`,
and the search can't tell the cases apart. A linear count is $O(n)$, ignoring the required bound. Using `<=` when counting
(the question asks for strictly less).

```python
import bisect


def count_below(readings: list[int], x: int) -> int:
    n = len(readings)
    # Rotation point: first index whose value is at most the last value (the minimum).
    lo, hi = 0, n - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if readings[mid] <= readings[-1]:
            hi = mid
        else:
            lo = mid + 1
    p = lo
    # readings[p:] and readings[:p] are each sorted; count values < x in both.
    return (bisect.bisect_left(readings, x, p, n) - p) + bisect.bisect_left(readings, x, 0, p)
```
