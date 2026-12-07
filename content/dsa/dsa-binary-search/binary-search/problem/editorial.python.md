## Intuition

In a sorted list, the qualifying members form one contiguous block: everything from the first value `>= lo` up to (but
not including) the first value `> hi`. Finding both ends is a boundary search, $O(\log n)$ each.

## Algorithm

1. If `lo > hi`, return 0.
2. `start` = first index with `points[i] >= lo`.
3. `end` = first index with `points[i] > hi`, which for integers is the first index with `points[i] >= hi + 1`
   .
4. Return `end - start`.

With the standard library this is `bisect_right(..., hi) - bisect_left(..., lo)`.

## Why it's correct

Indices before `start` hold values `< lo`, and indices from `end` on hold values `> hi`, because the list is sorted. So
exactly the indices in `[start, end)` hold values in `[lo, hi]`.

## Complexity

- Time: $O(\log n)$.
- Space: $O(1)$.

## Common mistakes

A linear scan is $O(n)$ and misses the point. Using `bisect_left` for both ends drops the members whose points equal
`hi`.

```python
def first_at_least(points: list[int], x: int) -> int:
    # First index i with points[i] >= x (or len(points) if there is none).
    lo, hi = 0, len(points)
    while lo < hi:
        mid = (lo + hi) // 2
        if points[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo


def count_in_range(points: list[int], lo: int, hi: int) -> int:
    if lo > hi:
        return 0
    # Values in [lo, hi] occupy indices [first_at_least(lo), first_at_least(hi + 1)).
    return first_at_least(points, hi + 1) - first_at_least(points, lo)
```
