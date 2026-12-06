## Intuition

Trying every way to cut the sequence into groups is exponential. But if we fix a weight limit `cap`, checking whether the
crates fit is a single greedy pass, and a larger `cap` can only make that easier. So binary search for the smallest `cap`
that fits.

## The check

Load crates in order. Start a new truck when the next crate would push the load above `cap` **or** the current truck already
holds `maxCrates` crates. The limit fits if no single crate exceeds `cap` and at most `trucks` trucks were used.

Greedy is optimal: take any valid loading with at most `trucks` trucks. Its first truck holds some prefix; greedy's first
truck holds the longest prefix allowed by both rules, so it holds at least as many crates. The crates left for the remaining
trucks are then a suffix of what the other loading had left, which is no harder to load. Repeating the argument, greedy
never uses more trucks than any valid loading.

## Algorithm

1. `lo = 0`, `hi = total weight`. With `cap = total`, only the crate-count rule can force new trucks, and
   `trucks * maxCrates >= n` guarantees that's enough, so `hi` is feasible.
2. Binary search the smallest feasible `cap`.

## Complexity

- Time: $O(n \log W)$ where $W$ is the total weight (up to $10^{14}$, about 47 iterations).
- Space: $O(1)$.

## Common mistakes

Forgetting the per-truck crate limit in the check. For weights [1, 1, 1, 100] with two trucks of at most two crates each,
ignoring the limit gives 100 (loads [1, 1, 1] and [100]), but the real answer is 101 ([1, 1] and [1, 100]). Using `int`
for the total. Starting `hi` below a feasible value, which returns an infeasible answer.

```cpp
bool fits(const vector<int>& weights, int trucks, int maxCrates, long long cap) {
    int used = 1, crates = 0;
    long long load = 0;
    for (int w : weights) {
        if (w > cap) return false;
        if (load + w > cap || crates == maxCrates) {
            used++;
            load = 0;
            crates = 0;
        }
        load += w;
        crates++;
    }
    return used <= trucks;
}

long long minHeaviestTruck(const vector<int>& weights, int trucks, int maxCrates) {
    long long lo = 0, hi = 0;
    for (int w : weights) hi += w;
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        if (fits(weights, trucks, maxCrates, mid)) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}
```
