---
id: interval-dp
version: 1
---

# Interval DP

Some problems repeatedly combine **adjacent** pieces of a sequence, or cut a sequence into pieces, and the cost of each step
depends on the pieces involved. Greedy choices ("merge the cheapest pair first") fail because an early merge changes every
later cost. The fix is to think about the **last** step on a range: whatever happened before it happened independently on
the two sides.

## The state

`dp[l][r]` = the best answer for the range `l..r` on its own. The final step on that range combines a left part `l..k` and a
right part `k+1..r` for some split `k`, so

$$dp[l][r] = \min_{l \le k < r}\big(dp[l][k] + dp[k+1][r]\big) + \text{cost}(l, r),$$

with `dp[i][i]` the base case (often 0). Here `cost(l, r)` is the cost of that last step, which in many problems depends only on
the range (for example, its total size, computed in $O(1)$ with prefix sums).

## Filling by length

`dp[l][r]` needs strictly shorter ranges, so the loops run over the range **length** first:

```cpp
for (int len = 2; len <= n; len++)
    for (int l = 0; l + len - 1 < n; l++) {
        int r = l + len - 1;
        long long best = LLONG_MAX;
        for (int k = l; k < r; k++)
            best = std::min(best, dp[l][k] + dp[k + 1][r]);
        dp[l][r] = best + (pre[r + 1] - pre[l]);   // cost of the last step
    }
```

Looping `l` from 0 upward with `r` inside does **not** work: `dp[l][r]` would read `dp[k+1][r]` with `k+1 > l`, a row that
isn't filled yet. Filling by length (or `l` from `n-1` down to 0) avoids that.

## Why the last step?

Thinking about the **first** step leaves a messy remainder (two pieces merged somewhere in the middle). The last step always
splits the range into two independent subranges, which is exactly what makes the subproblems clean. "What happens last?" is
the key question in every interval DP.

## Variants

- **Cutting** (a rod, a string): the first cut splits the range into two independent pieces; same recurrence, read the other
  way.
- **Removing elements** whose score depends on neighbours: choose which element in the range is removed **last**; its
  neighbours are then the range's borders.
- **Palindromic structure**: `dp[l][r]` compares `s[l]` and `s[r]` and shrinks from both ends, an interval DP with an $O(1)$
  transition.

## Cost

$O(n^2)$ states and $O(n)$ splits each: $O(n^3)$ time, $O(n^2)$ space. Fine for $n$ up to a few hundred.

> [!question]- Piles [2, 2, 2]: what is the minimum total cost of merging them into one, paying the merged size each time? 10. Merge any two (cost 4), then merge with the third (cost 6); both orders cost the same here.

## Key takeaways

- dp[l][r] is the answer for a range on its own; the transition tries every split k for the range's last step.
- Fill by increasing length so both subranges are ready.
- Ask "what happens last?" (or, for cutting, "what happens first?") to get two independent subranges.
- O(n³) time, O(n²) space; prefix sums make range costs O(1).
