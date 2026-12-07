---
id: binary-search
version: 1
---

# Binary search

Binary search finds a value in sorted data by repeatedly halving the range where it could be. A million elements take
about 20 steps. The idea is simple, but the details (where `lo` and `hi` point, `<` or `<=`, `mid` or `mid + 1`) cause
endless off-by-one bugs. The cure is to state exactly what your pointers mean and keep that true.

## The classic search

```python
def find(a: list[int], target: int) -> int:    # a is sorted ascending
    lo, hi = 0, len(a) - 1                     # target, if present, is in a[lo..hi]
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1                       # target is right of mid
        else:
            hi = mid - 1                       # target is left of mid
    return -1                                  # range became empty
```

**Invariant**: if the target is in the array, it is in `a[lo..hi]` (both ends included). Each step discards the half
that can't contain it, and excludes `mid` itself, which was already checked. When `lo > hi` the range is empty.

**Why `(lo + hi) // 2`?** `//` keeps `mid` an int (`/` would give a float, which can't index a list). Python ints don't
overflow, so the sum is safe; in C++ or Java you would write `lo + (hi - lo) / 2` to avoid overflow.

## Finding a boundary

Most real uses aren't "is x present" but "where does something start": the first element `>= x`, the last element
`<= x`, the first day a condition becomes true. Use a **half-open** range and a loop that never stops early:

```python
# First index i with a[i] >= x, or n if there is none.
def lower_bound(a: list[int], x: int) -> int:
    lo, hi = 0, len(a)       # the answer is in [lo, hi]
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= x:
            hi = mid         # mid could be the answer: keep it
        else:
            lo = mid + 1     # mid is too small: discard it
    return lo                # lo == hi
```

**Invariant**: everything before `lo` is `< x`, everything from `hi` on is `>= x`. When they meet, `lo` is the
boundary. `hi` starts at `n`, so "no element qualifies" is a valid answer.

> [!warning] Infinite loops
> With `while lo < hi`, the update `lo = mid` can loop forever when `hi = lo + 1` (mid rounds down to `lo`). In this
> template the side that keeps `mid` is the `hi` side, and `lo` always moves to `mid + 1`. If you need `lo = mid`,
> round `mid` up instead: `(lo + hi + 1) // 2`.

## bisect_left and bisect_right

The `bisect` module does this for you on sorted lists:

- `bisect.bisect_left(a, x)`: the first index whose item is `>= x` (C++ calls it `lower_bound`).
- `bisect.bisect_right(a, x)`: the first index whose item is `> x` (`upper_bound`).

Both return an index directly, and accept `lo`/`hi` to search part of a list and `key=` to search by a derived value.
Useful consequences:

```python
import bisect

first = bisect.bisect_left(a, x)
last = bisect.bisect_right(a, x)
copies = last - first                       # occurrences of x
present = first < len(a) and a[first] == x
```

All of these are $O(\log n)$. They only work on a sorted **list**: a `set` or `dict` has no order to search, so keep a
sorted list alongside it (or sort the keys) when you need these queries.

## Searching a condition

Binary search works on anything **monotonic**: a sequence of answers that is `false, false, …, true, true`. "The first
index where the condition is true" is a boundary search with `a[mid] >= x` replaced by `condition(mid)`. That idea
powers binary search on the answer, the next lesson.

> [!question]- In a sorted array of 1,000,000 elements, how many steps does binary search take at most?
> About 20, since $2^{20} \approx 10^6$.

## Key takeaways

- Halve the search range each step: $O(\log n)$ on sorted data.
- State the invariant: "the answer is in `[lo, hi]`" (closed) or "before `lo` fails, from `hi` on passes" (boundary).
- Compute `mid` as `(lo + hi) // 2`; with `while lo < hi`, never set `lo = mid` unless `mid` rounds up.
- `bisect_left` finds the first `>= x`, `bisect_right` the first `> x`; their difference counts copies.
- Any monotonic false-then-true condition can be binary searched.
