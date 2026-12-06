---
id: unbounded-choices
version: 1
---

# Unlimited choices

When you can use each option **as many times as you like** (coins of each denomination, boxes of each size, tiles of each
length), and you need to hit an exact total, the problem is an **unbounded knapsack**. One array indexed by the total, filled
from small totals to large, answers "fewest", "cheapest" or "how many ways".

## Minimum cost to reach exactly W

Let `dp[w]` be the cheapest way to make total exactly `w`. The last option used is some item `i` with size `s_i <= w`, and the
rest is a cheapest way to make `w - s_i`:

$$dp[w] = \min_{i:\ s_i \le w} \big(dp[w - s_i] + c_i\big), \qquad dp[0] = 0.$$

```cpp
const long long INF = LLONG_MAX;
std::vector<long long> dp(W + 1, INF);
dp[0] = 0;
for (int w = 1; w <= W; w++)
    for (size_t i = 0; i < size.size(); i++)
        if (size[i] <= w && dp[w - size[i]] != INF)
            dp[w] = std::min(dp[w], dp[w - size[i]] + cost[i]);
// dp[W] == INF means W can't be made exactly
```

Totals are processed in increasing order, so `dp[w - s_i]` is final when `dp[w]` needs it, and since the same item can be the
"last" choice again for the smaller total, unlimited repeats are allowed automatically. Cost: $O(W \cdot k)$ for $k$ items.

## Impossible totals

Some totals can't be made at all (sizes 4 and 6 never make an odd total). Keep them at a sentinel, never extend from the
sentinel (`dp[w - s] != INF` check), and translate it to the problem's "impossible" answer at the end.

## Counting ways: combinations versus sequences

For "how many ways to make W", the **loop order** decides what counts as different:

```cpp
// Combinations (3+1 and 1+3 are the same way): items outer, totals inner.
for (int s : sizes) for (int w = s; w <= W; w++) ways[w] += ways[w - s];

// Sequences (3+1 and 1+3 are different): totals outer, items inner.
for (int w = 1; w <= W; w++) for (int s : sizes) if (s <= w) ways[w] += ways[w - s];
```

With items in the outer loop, each item's uses are all added before the next item is considered, so every combination is
built in one fixed order. With totals outer, any item can come last at every step, so orders are counted separately.

## Greedy doesn't work here

"Take as much of the best value-per-size option as possible" fails: with sizes 3 and 5 and target 11, starting with 5s leaves
a remainder that can't be made, while 3 + 3 + 5 works. The DP considers every last choice.

> [!question]- Sizes 3 and 5 with costs 4 and 6: what is the cheapest way to make exactly 11?
> 14: two 3s and one 5 (4 + 4 + 6). No combination of only 5s and 3s with fewer pieces sums to 11.

## Key takeaways

- Unlimited copies + exact total = unbounded knapsack: `dp[w] = min over items of dp[w - s] + c`.
- Fill totals in increasing order; repeats are allowed automatically.
- Keep impossible totals at a sentinel and never extend from it.
- Counting: items outer gives combinations; totals outer gives ordered sequences.
- $O(W \cdot k)$; greedy by value-per-size can fail.
