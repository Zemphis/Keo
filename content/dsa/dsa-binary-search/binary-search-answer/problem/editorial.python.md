## Intuition

Choosing the best `k` sites directly is a hard search. Checking a guess is easy: "can the tents all be at least `g`
apart?" And the check is monotonic: if a gap of `g` is achievable, any smaller gap is too. So binary search for the
largest `g` that passes.

## The check

Sort the sites. Put the first tent on the leftmost site, then walk right and pitch a tent at every site at least `g`
beyond the last tent. If this greedy placement reaches `k` tents, `g` is achievable.

Greedy is safe: given any valid placement, moving its first tent to the leftmost site keeps every gap at least `g`, and
the same argument repeats for each next tent (the earliest allowed site is never worse than a later one). So if any
placement works, the greedy one does too.

## Algorithm

1. Sort `sites`.
2. Binary search `g` in `[0, max - min]` for the **largest** value where the check passes. Because the feasible side
   keeps `mid` (`lo = mid`), compute `mid` rounding up.

## Complexity

- Time: $O(n \log n)$ for sorting plus $O(n \log R)$ for the search, where $R \le 10^9$ (about 30 checks).
- Space: $O(1)$ beyond the sorted copy.

## Common mistakes

Forgetting to sort. Rounding `mid` down with `lo = mid`, which loops forever when `hi = lo + 1`. Starting the greedy
somewhere other than the leftmost site.

```python
def fits(sites: list[int], k: int, gap: int) -> bool:
    # Can k tents be placed on the sorted sites with every gap at least `gap`?
    placed, last = 1, sites[0]  # greedy: always use the first site
    for x in sites:
        if x - last >= gap:
            placed += 1
            last = x
            if placed >= k:
                return True
    return placed >= k


def max_min_gap(sites: list[int], k: int) -> int:
    sites = sorted(sites)
    lo, hi = 0, sites[-1] - sites[0]  # the answer is in [lo, hi]
    while lo < hi:
        mid = (lo + hi + 1) // 2  # round up: the feasible side keeps mid
        if fits(sites, k, mid):
            lo = mid
        else:
            hi = mid - 1
    return lo
```
