## Intuition

The log is two increasing runs placed back to back. If we knew where the second run starts, each run would be sorted and
counting values below `x` would be two ordinary binary searches.

## Algorithm

1. **Rotation point.** Every value in the first run is greater than the last value of the array; every value in the
   second run is at most it. So `readings[i] <= readings.back()` is false...false true...true; binary search the first true
   index `p`. (If the array isn't rotated, `p = 0`.)
2. **Count.** `lower_bound` on `readings[p..n)` gives how many values there are below `x`; the same on `readings[0..p)`.
   Add them.

## Why it's correct

The two runs partition the array and each is sorted, so `lower_bound` on each run counts exactly its values below `x`. The
predicate in step 1 is monotonic because the runs are increasing and the whole first run lies above the whole second run.

## Complexity

- Time: $O(\log n)$: three binary searches.
- Space: $O(1)$.

## Common mistakes

Comparing with `readings[0]` instead of the last element: for an unrotated array every element is at least `readings[0]`,
and the search can't tell the cases apart. A linear count is $O(n)$, ignoring the required bound. Using `<=` when counting
(the question asks for strictly less).

```cpp
int countBelow(const vector<int>& readings, int x) {
    int n = readings.size();
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (readings[mid] <= readings.back()) hi = mid;
        else lo = mid + 1;
    }
    int p = lo;
    int inSecond = lower_bound(readings.begin() + p, readings.end(), x) - (readings.begin() + p);
    int inFirst = lower_bound(readings.begin(), readings.begin() + p, x) - readings.begin();
    return inSecond + inFirst;
}
```
