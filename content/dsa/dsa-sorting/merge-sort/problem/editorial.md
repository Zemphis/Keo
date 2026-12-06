## Intuition

Checking every pair is $O(n^2)$, too slow for $10^5$ days. Divide and conquer splits the pairs into three groups: both
days in the left half, both in the right half, or one in each. The first two are smaller instances of the same problem.
For the cross pairs, the left day is always the earlier one, so only the **values** matter, and once both halves are
sorted they can be counted in linear time.

## Algorithm

`sortAndCount(lo, hi)` sorts `a[lo..hi)` and returns its big drops:

1. Recurse on both halves (they come back sorted, with their counts).
2. Count cross pairs: for each `y` in the right half (in increasing order), advance a pointer `i` in the left half past
   every value `<= y + d`. All of `a[i..mid)` exceed `y + d`, so add `mid - i`. As `y` grows, `y + d` grows, so `i`
   never moves back.
3. Merge the halves as in merge sort.

## Why it's correct

Each pair of days is split apart at exactly one level of the recursion, the first level whose midpoint separates them,
and is counted there as a cross pair, so every pair is counted once. At that point the left element is the earlier day
and sorting within each half doesn't change which side an element is on.

## Complexity

- Time: $O(n \log n)$: each level does a linear count plus a linear merge.
- Space: $O(n)$ for the buffer.

## Common mistakes

Using `int` for `y + d` (up to $2 \times 10^9$) or for the count (up to about $5 \times 10^9$). Counting during the merge
with the plain inversion formula only works for `d = 0`; with `d > 0` the condition differs from the merge's comparison,
so a separate two-pointer pass is cleaner.

```cpp
long long sortAndCount(vector<long long>& a, vector<long long>& tmp, int lo, int hi, long long d) {
    if (hi - lo <= 1) return 0;
    int mid = lo + (hi - lo) / 2;
    long long count = sortAndCount(a, tmp, lo, mid, d) + sortAndCount(a, tmp, mid, hi, d);
    int i = lo;
    for (int j = mid; j < hi; j++) {
        while (i < mid && a[i] <= a[j] + d) i++;
        count += mid - i;
    }
    int p = lo, q = mid, k = lo;
    while (p < mid && q < hi) tmp[k++] = (a[p] <= a[q]) ? a[p++] : a[q++];
    while (p < mid) tmp[k++] = a[p++];
    while (q < hi) tmp[k++] = a[q++];
    for (int t = lo; t < hi; t++) a[t] = tmp[t];
    return count;
}

long long countDrops(const vector<int>& prices, int d) {
    vector<long long> a(prices.begin(), prices.end()), tmp(prices.size());
    return sortAndCount(a, tmp, 0, (int)a.size(), d);
}
```
