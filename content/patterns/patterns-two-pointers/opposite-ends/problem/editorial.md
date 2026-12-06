## Intuition

The weights are sorted, so pair sums can be steered: moving the left pointer right increases the sum, moving the right
pointer left decreases it. Start at both ends, record each pair's distance from the target, and move the pointer that
brings the sum toward the target.

## Algorithm

1. `l = 0`, `r = n - 1`, `best = infinity`.
2. While `l < r`: compute `s = weights[l] + weights[r]` in `long long`, update `best` with `|s - target|`, then move `l`
   right if `s < target`, `r` left if `s > target`, or stop if they are equal.

## Why it's correct

If `s < target`, every pair `(l, j)` with `j < r` has a sum at most `s`, so it is at least as far below the target: the
left weight can't appear in a closer pair and is safely retired. The case `s > target` is symmetric. Every pair is either
examined or ruled out this way, so the minimum is found.

## Complexity

- Time: $O(n)$.
- Space: $O(1)$.

## Common mistakes

Computing the sum in `int`: two weights of $\pm 10^9$ give $\pm 2 \times 10^9$, and the gap to a target of
$\mp 2 \times 10^9$ can reach $4 \times 10^9$. Checking all pairs is $O(n^2)$, too slow for $10^5$ weights.

```cpp
long long closestPairGap(const vector<int>& weights, int target) {
    int l = 0, r = (int)weights.size() - 1;
    long long best = LLONG_MAX;
    while (l < r) {
        long long s = (long long)weights[l] + weights[r];
        long long gap = s >= target ? s - target : target - s;
        best = min(best, gap);
        if (s < target) l++;
        else if (s > target) r--;
        else break;
    }
    return best;
}
```
