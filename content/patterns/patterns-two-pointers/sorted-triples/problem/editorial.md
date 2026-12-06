## Intuition

A set is just three positions, and its total doesn't depend on the order of the shelf, so sort the prices. Counting totals
inside a range is easier as a difference of two one-sided counts: sets with total at most `hi`, minus sets with total at
most `lo - 1`. And one-sided counts are a fix-one, sweep-two pattern.

## Algorithm

`countAtMost(x)` on the sorted array:

1. For each `i`, set `l = i + 1`, `r = n - 1`.
2. While `l < r`: if `a[i] + a[l] + a[r] <= x`, then every `r'` in `l+1..r` also works (smaller values), so add `r - l`
   and move `l` right; otherwise the largest value is too big for `a[i] + a[l]`, so move `r` left.

Answer: `countAtMost(hi) - countAtMost(lo - 1)`.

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

Skipping duplicate prices (sets of **positions** are counted, so equal prices still form distinct sets). Using `int` for
the count: $\binom{3000}{3} \approx 4.5 \times 10^9$. Counting `[lo, hi]` with a single sweep that tries to move both
bounds at once, which is error-prone; the difference of two counts is simpler.

```cpp
long long countAtMost(const vector<long long>& a, long long x) {
    long long count = 0;
    int n = a.size();
    for (int i = 0; i < n; i++) {
        int l = i + 1, r = n - 1;
        while (l < r) {
            if (a[i] + a[l] + a[r] <= x) {
                count += r - l;
                l++;
            } else {
                r--;
            }
        }
    }
    return count;
}

long long countTrios(vector<int> prices, int lo, int hi) {
    vector<long long> a(prices.begin(), prices.end());
    sort(a.begin(), a.end());
    return countAtMost(a, hi) - countAtMost(a, (long long)lo - 1);
}
```
