## Intuition

Assign couriers one at a time, in order. Once the first `k` couriers are placed, the best way to place the rest depends only on
**which** routes are still free, not on who took which. So the state is the set of taken routes, a mask of at most 15 bits,
and the courier to place next is the number of bits set.

## The DP

- **State**: `dp[mask]` = minimum cost for couriers `0..k-1` (where `k = popcount(mask)`) to take exactly the routes in `mask`.
- **Transition**: for every route `j` not in `mask`, `dp[mask | 1 << j] = min(…, dp[mask] + cost[k][j])`.
- **Base**: `dp[0] = 0`. **Order**: increasing `mask`. **Answer**: `dp[2^n - 1]`.

## Why it's correct

Every complete assignment, read courier by courier, passes through masks `∅ ⊂ {j₀} ⊂ {j₀, j₁} ⊂ …`, adding `cost[k][j_k]` at
step `k`; the DP considers every such chain, and `dp[mask]` keeps only the cheapest way to reach each mask, which is safe
because the cost of finishing from `mask` doesn't depend on how it was reached. Each transition sets a bit, so it moves to a
larger mask, which is processed later.

## Complexity

- Time: $O(2^n \cdot n)$, about $5 \times 10^5$ steps for $n = 15$.
- Space: $O(2^n)$.

The maximum total is $15 \times 10^6$, which fits in `int`.

## Common mistakes

Carrying a separate index for the courier (`dp[k][mask]`), which wastes a factor of `n` in memory because `k` is implied.
Greedily giving each courier their cheapest free route; on `[[1, 2], [1, 100]]` it pays 101 instead of 3. Trying all
permutations, $15! \approx 1.3 \times 10^{12}$.

```cpp
int minDispatchCost(const vector<vector<int>>& cost) {
    int n = cost.size();
    const int INF = INT_MAX;
    vector<int> dp(1 << n, INF);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] == INF) continue;
        int k = __builtin_popcount(mask);
        if (k == n) continue;
        for (int j = 0; j < n; j++)
            if (!(mask >> j & 1)) {
                int next = mask | (1 << j);
                dp[next] = min(dp[next], dp[mask] + cost[k][j]);
            }
    }
    return dp[(1 << n) - 1];
}
```
