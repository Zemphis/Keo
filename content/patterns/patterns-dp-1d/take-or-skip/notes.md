---
id: take-or-skip
version: 1
---

# Take or skip

A row of items, each with a value, and a rule that choosing one item forbids some of its neighbours: no two adjacent
houses, at least a day of rest between shifts, ads at least three slots apart. Maximise the total. Greedy ("take the biggest
first") fails, but a one-dimensional DP with a take-or-skip decision solves it in linear time.

## The state and the decision

Let `dp[i]` be the best total using only the **first `i` items**. Look at the last of them, item `i - 1`:

- **skip it**: the best is `dp[i - 1]`;
- **take it**: add its value, and the nearest item you may also take is `gap` positions earlier, so the rest comes from
  `dp[i - gap]` (the first `i - gap` items).

$$dp[i] = \max(dp[i-1],\ v_{i-1} + dp[i - \text{gap}]), \qquad dp[0] = 0,$$

with `dp[negative] = 0`. For "no two adjacent", `gap = 2`; for "at least two items between chosen ones", `gap = 3`.

```cpp
long long best(const std::vector<int>& v, int gap) {
    int n = v.size();
    std::vector<long long> dp(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long take = v[i - 1] + (i - gap >= 0 ? dp[i - gap] : 0);
        dp[i] = std::max(dp[i - 1], take);
    }
    return dp[n];
}
```

## Why greedy fails

Values [6, 7, 6] with no two adjacent: greedily taking the 7 gives 7, but taking both 6s gives 12. A large value can block
two neighbours that are worth more together. The DP considers both options at every position.

## Space

`dp[i]` only reads the last `gap` entries, so a few variables (or a small rolling array) suffice: $O(1)$ extra space. Keep the
full array if you need to **reconstruct** which items were chosen (walk back: if `dp[i] != dp[i - 1]`, item `i - 1` was taken;
jump to `i - gap`).

## Variants

- **Negative values**: skipping is always allowed, so negative items are simply never taken; the recurrence handles it.
- **Circular rows** (first and last are neighbours): solve twice, once without the first item and once without the last,
  and take the better.
- **Different penalties**: the same "last decision" reasoning works whenever the effect of a choice reaches a fixed distance.

> [!question]- With no two adjacent items allowed, what is the best total for [3, 8, 9, 2, 4]?
> 16: take 3, 9 and 4. Taking 8 and 2 (or 8 and 4) gives at most 12.

## Key takeaways

- `dp[i]` = best using the first i items; decide about the last item: skip (`dp[i-1]`) or take (`v + dp[i-gap]`).
- The gap encodes the spacing rule: 2 for "no two adjacent", 3 for "two in between".
- Greedy fails because a big item can block neighbours worth more together.
- Only the last few states are read: $O(1)$ extra space unless you reconstruct the choice.
