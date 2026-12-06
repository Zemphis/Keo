## Intuition

The answer is one entry of the sorted list of distances. Sorting all of them costs $O(n \log n)$, but quickselect
finds a single order statistic in expected $O(n)$: partition around a random pivot, then continue only on the side
that contains the wanted index.

## Algorithm

1. Compute `dist[i] = |stations[i] - depot|` as `long long`: two values of $\pm 10^9$ can be $2 \times 10^9$ apart, more
   than an `int` holds.
2. Let `target = k - 1` and work on the range `[lo, hi]`.
3. Move a random element to `hi`, Lomuto-partition, and look at the pivot's final index `i`. Return it if `i == target`;
   otherwise shrink the range to the side containing `target`.

`std::nth_element(dist.begin(), dist.begin() + (k - 1), dist.end())` does the same job and is perfectly acceptable.

## Why it's correct

After partitioning, the pivot is at its sorted position and every element left of it is smaller, every element right of
it at least as large. So the element at sorted index `target` is in the side containing `target`, and the same
reasoning applies to that side. The range shrinks every round, so the loop ends.

## Complexity

- Time: $O(n)$ expected (the kept range shrinks geometrically on average); $O(n^2)$ in the very unlikely worst case.
- Space: $O(n)$ for the distances.

## Common mistakes

Computing `abs(stations[i] - depot)` in `int`, which overflows for far-apart positions. Using `k` as an index instead of
`k - 1`. With many equal distances, Lomuto partitioning is slower (equal keys all go right) but still correct.

```cpp
long long kthClosest(const vector<int>& stations, int depot, int k) {
    vector<long long> dist;
    dist.reserve(stations.size());
    for (int s : stations) {
        long long d = (long long)s - depot;  // can exceed int
        dist.push_back(d < 0 ? -d : d);
    }

    int target = k - 1, lo = 0, hi = (int)dist.size() - 1;
    unsigned long long seed = 88172645463325252ULL;  // xorshift: a small random generator
    while (lo < hi) {
        seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17;
        swap(dist[lo + seed % (hi - lo + 1)], dist[hi]);  // random pivot to the end
        long long pivot = dist[hi];
        int i = lo;
        for (int j = lo; j < hi; j++)
            if (dist[j] < pivot) swap(dist[i++], dist[j]);
        swap(dist[i], dist[hi]);
        if (i == target) return dist[i];
        if (target < i) hi = i - 1;
        else lo = i + 1;
    }
    return dist[lo];
}
```
