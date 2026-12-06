## Intuition

In a sorted list, the qualifying members form one contiguous block: everything from the first value `>= lo` up to (but
not including) the first value `> hi`. Finding both ends is a boundary search, $O(\log n)$ each.

## Algorithm

1. If `lo > hi`, return 0.
2. `start` = first index with `points[i] >= lo`.
3. `end` = first index with `points[i] > hi`, which for integers is the first index with `points[i] >= hi + 1`
   (computed in `long long` so `hi + 1` can't overflow).
4. Return `end - start`.

With the standard library this is `upper_bound(..., hi) - lower_bound(..., lo)`.

## Why it's correct

Indices before `start` hold values `< lo`, and indices from `end` on hold values `> hi`, because the list is sorted. So
exactly the indices in `[start, end)` hold values in `[lo, hi]`.

## Complexity

- Time: $O(\log n)$.
- Space: $O(1)$.

## Common mistakes

A linear scan is $O(n)$ and misses the point. Using `lower_bound` for both ends drops the members whose points equal
`hi`.

```cpp
int firstAtLeast(const vector<int>& points, long long x) {
    int lo = 0, hi = points.size();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (points[mid] >= x) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int countInRange(const vector<int>& points, int lo, int hi) {
    if (lo > hi) return 0;
    return firstAtLeast(points, (long long)hi + 1) - firstAtLeast(points, lo);
}
```
