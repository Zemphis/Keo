## Intuition

A set is just three positions, and its total doesn't depend on the order of the shelf, so sort the prices. Counting totals
inside a range is easier as a difference of two one-sided counts: sets with total at most `hi`, minus sets with total at
most `lo - 1`. And one-sided counts are a fix-one, sweep-two pattern.

## Algorithm

`count_at_most(x)` on the sorted array:

1. For each `i`, set `l = i + 1`, `r = n - 1`.
2. While `l < r`: if `a[i] + a[l] + a[r] <= x`, then every `r'` in `l+1..r` also works (smaller values), so add `r - l`
   and move `l` right; otherwise the largest value is too big for `a[i] + a[l]`, so move `r` left.

Answer: `count_at_most(hi) - count_at_most(lo - 1)`.

## Why it's correct

Sorting maps sets of positions one-to-one onto sets of positions of the sorted array, with the same totals. For a fixed
smallest index `i`, the sweep counts each pair `(l, r')` exactly once: pairs are counted when `l` is the left pointer and
the sum with the current `r` fits; pairs rejected by moving `r` left have a sum that is too large even with the smallest
remaining `l`. Every set with total at most `hi` is counted in the first call, and those with total at most `lo - 1` are
removed by the second.

## Complexity

- Time: $O(n^2)$ for two sweeps, plus $O(n \log n)$ for sorting. For $n = 3000$, about $9 \times 10^6$ steps.
- Space: $O(n)$.

## Common mistakes

Skipping duplicate prices (sets of **positions** are counted, so equal prices still form distinct sets). Counting `[lo, hi]` with a single sweep that tries to move both
bounds at once, which is error-prone; the difference of two counts is simpler.

```python
def count_at_most(a: list[int], x: int) -> int:
    # Number of index triples i < j < k (of the sorted list) with a[i] + a[j] + a[k] <= x.
    count = 0
    n = len(a)
    for i in range(n):
        rest = x - a[i]
        l, r = i + 1, n - 1
        while l < r:
            if a[l] + a[r] <= rest:
                count += r - l  # a[l] pairs with every index l+1..r
                l += 1
            else:
                r -= 1
    return count


def count_trios(prices: list[int], lo: int, hi: int) -> int:
    a = sorted(prices)  # only values matter, so sorting is safe
    return count_at_most(a, hi) - count_at_most(a, lo - 1)
```
