## Intuition

Because the level never rises, "level at least `minLevel`" is true for an initial run of days and false afterwards. The
answer is the end of that run: one before the first day the level is too low.

## Algorithm

Binary search for the first day with `levels[day] < minLevel` over the half-open range `[0, n)`:

- if `levels[mid] < minLevel`, the first bad day is `mid` or earlier: `hi = mid`;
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
`std::lower_bound` with the default comparator on decreasing data, which assumes increasing order.

```cpp
int lastSafeDay(const vector<int>& levels, int minLevel) {
    int lo = 0, hi = levels.size();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (levels[mid] < minLevel) hi = mid;
        else lo = mid + 1;
    }
    return lo - 1;
}
```
