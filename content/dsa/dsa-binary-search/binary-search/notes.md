---
id: binary-search
version: 1
---

# Binary search

Binary search finds a value in sorted data by repeatedly halving the range where it could be. A million elements take
about 20 steps. The idea is simple, but the details (where `lo` and `hi` point, `<` or `<=`, `mid` or `mid + 1`) cause
endless off-by-one bugs. The cure is to state exactly what your pointers mean and keep that true.

## The classic search

```cpp
int find(const std::vector<int>& a, int target) {     // a is sorted ascending
    int lo = 0, hi = (int)a.size() - 1;               // target, if present, is in a[lo..hi]
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;            // target is right of mid
        else hi = mid - 1;                            // target is left of mid
    }
    return -1;                                        // range became empty
}
```

**Invariant**: if the target is in the array, it is in `a[lo..hi]` (both ends included). Each step discards the half
that can't contain it, and excludes `mid` itself, which was already checked. When `lo > hi` the range is empty.

**Why `lo + (hi - lo) / 2`?** `(lo + hi) / 2` can overflow when both are large. The rewritten form can't.

## Finding a boundary

Most real uses aren't "is x present" but "where does something start": the first element `>= x`, the last element
`<= x`, the first day a condition becomes true. Use a **half-open** range and a loop that never stops early:

```cpp
// First index i with a[i] >= x, or n if there is none.
int lowerBound(const std::vector<int>& a, int x) {
    int lo = 0, hi = (int)a.size();      // the answer is in [lo, hi]
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid;       // mid could be the answer: keep it
        else lo = mid + 1;               // mid is too small: discard it
    }
    return lo;                           // lo == hi
}
```

**Invariant**: everything before `lo` is `< x`, everything from `hi` on is `>= x`. When they meet, `lo` is the
boundary. `hi` starts at `n`, so "no element qualifies" is a valid answer.

> [!warning] Infinite loops
> With `while (lo < hi)`, the update `lo = mid` can loop forever when `hi = lo + 1` (mid rounds down to `lo`). In this
> template the side that keeps `mid` is the `hi` side, and `lo` always moves to `mid + 1`. If you need `lo = mid`,
> round `mid` up instead: `lo + (hi - lo + 1) / 2`.

## lower_bound and upper_bound

The standard library does this for you on sorted ranges:

- `std::lower_bound(b, e, x)`: iterator to the first element `>= x`.
- `std::upper_bound(b, e, x)`: iterator to the first element `> x`.

Subtract `a.begin()` to get an index. Useful consequences:

```cpp
auto first = std::lower_bound(a.begin(), a.end(), x);
auto last = std::upper_bound(a.begin(), a.end(), x);
int copies = last - first;                          // occurrences of x
bool present = first != a.end() && *first == x;
```

All of these are $O(\log n)$. On a `std::set` or `std::map` use the member functions (`s.lower_bound(x)`); the free
functions would be linear there.

## Searching a condition

Binary search works on anything **monotonic**: a sequence of answers that is `false, false, …, true, true`. "The first
index where the condition is true" is a boundary search with `a[mid] >= x` replaced by `condition(mid)`. That idea
powers binary search on the answer, the next lesson.

> [!question]- In a sorted array of 1,000,000 elements, how many steps does binary search take at most?
> About 20, since $2^{20} \approx 10^6$.

## Key takeaways

- Halve the search range each step: $O(\log n)$ on sorted data.
- State the invariant: "the answer is in `[lo, hi]`" (closed) or "before `lo` fails, from `hi` on passes" (boundary).
- Compute `mid` as `lo + (hi - lo) / 2`; with `while (lo < hi)`, never set `lo = mid` unless `mid` rounds up.
- `lower_bound` finds the first `>= x`, `upper_bound` the first `> x`; their difference counts copies.
- Any monotonic false-then-true condition can be binary searched.
