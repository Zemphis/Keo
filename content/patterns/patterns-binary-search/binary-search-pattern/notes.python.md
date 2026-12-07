---
id: binary-search-pattern
version: 1
---

# Recognising binary search

"Sorted array, find x" is the obvious binary search. The less obvious ones are where most interview problems live: a
monotonic yes/no question over indices or values, a huge range of possible answers with a cheap check, data that is only
partly sorted. The unifying idea is one template and one question: **what is the predicate?**

## One template: the first true

Almost every binary search can be phrased as: there is a predicate `ok(x)` that is `false` for small `x` and `true` from
some point on (or the reverse). Find the boundary.

```python
# Smallest x in [lo, hi] with ok(x) true; returns hi + 1 if none (choose hi accordingly).
lo, hi = LO, HI + 1                    # half-open: [lo, hi)
while lo < hi:
    mid = (lo + hi) // 2
    if ok(mid):
        hi = mid                       # mid might be the answer
    else:
        lo = mid + 1                   # mid is too small
return lo
```

Everything else is choosing `ok`, `LO` and `HI`. For the **last** `x` where a predicate holds, search for the first `x`
where it **fails** and subtract one.

## The cues

| Wording or situation                                      | Predicate                                                               |
| --------------------------------------------------------- | ----------------------------------------------------------------------- |
| Sorted array, first/last position of a value or threshold | `a[i] >= x` (or `> x`)                                                  |
| "Minimum capacity / speed / time such that…"              | `canDoItWith(x)` (monotonic: more capacity is never worse)              |
| "Maximise the minimum gap / distance"                     | `canAchieveAtLeast(x)`                                                  |
| Rotated sorted array                                      | compare with an endpoint: `a[i] < a[0]` separates the two sorted halves |
| Peak in a "mountain" array                                | `a[i] > a[i + 1]` (false on the way up, true on the way down)           |
| Large answer range, cheap check                           | binary search on the answer                                             |
| Square root, real-valued answer                           | `mid * mid >= n`, or a fixed number of iterations for doubles           |

## How to recognise it quickly

Ask three questions:

1. **Is there a yes/no question that flips exactly once** as some quantity increases?
2. **Can I answer that question fast** (in $O(1)$, $O(\log n)$ or $O(n)$)?
3. **Is the range of the quantity known** (indices `0..n`, or values `lo..hi`)?

If all three are yes, binary search applies, and the cost is (check cost) × $\log$(range).

## Pitfalls

- **Wrong bounds**: the answer must be inside `[LO, HI]`. Think of the smallest and largest conceivable answers.
- **Infinite loops**: with `lo = mid` updates, round `mid` up; the template above avoids it by always moving `lo` past
  `mid`.
- **Overflow**: none in Python, whose integers are unbounded, so `(lo + hi) // 2` is safe. Use `//`, never `/`, or `mid` becomes a float.
- **Non-monotonic predicates**: if "yes" can turn back into "no", binary search silently gives wrong answers. Check
  monotonicity before relying on it.

> [!question]- "Find the first day the plant is taller than 50 cm" given daily heights that never decrease. What is the predicate?
> `height[d] > 50`: false for early days and true from some day on, so binary search the first true.

## Key takeaways

- Every binary search is "find where a monotonic predicate flips"; write the predicate first.
- One template: half-open `[lo, hi)`, `hi = mid` when `ok(mid)`, else `lo = mid + 1`.
- Cues: sorted or rotated data, "minimum such that…", "maximise the minimum…", big answer ranges with cheap checks, peaks.
- Check monotonicity, bounds, and that `mid` uses integer division.
