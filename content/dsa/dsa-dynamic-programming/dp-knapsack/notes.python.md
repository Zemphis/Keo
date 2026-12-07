---
id: dp-knapsack
version: 1
---

# Knapsack problems

You have a limited budget (capacity, weight limit, time) and a set of items, each with a cost and a value. Which items
maximise the total value without going over the limit? This is the **knapsack problem**, and its DP table is one of the
most reused patterns in interviews: budget allocation, subset sums, partitioning, and coin problems are all variations.

## 0/1 knapsack

Each item can be taken **at most once**. Greedy by value-per-cost fails: with capacity 10 and items (cost 6, value 30),
(5, 20), (5, 20), the best ratio is the first item, but the two others together give 40.

**State**: `dp[i][w]` = best value using only the first `i` items with total cost at most `w`.

**Transition**: item `i` (cost `c`, value `v`) is either skipped or taken:

$$dp[i][w] = \max\big(dp[i-1][w],\ dp[i-1][w - c] + v\big) \quad (\text{second option only if } w \ge c).$$

**Base case**: `dp[0][w] = 0` (no items, no value).

```python
def knapsack(cost: list[int], value: list[int], W: int) -> int:
    n = len(cost)
    dp = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for w in range(W + 1):
            dp[i][w] = dp[i - 1][w]                                        # skip item i
            if w >= cost[i - 1]:
                dp[i][w] = max(dp[i][w], dp[i - 1][w - cost[i - 1]] + value[i - 1])   # take it
    return dp[n][W]
```

**Recovering the chosen items**: walk back from `dp[n][W]`. If `dp[i][w] != dp[i-1][w]`, item `i` was taken; subtract its
cost from `w`. Either way move to row `i - 1`.

## One row is enough

Row `i` only reads row `i - 1`. Keep a single array and loop the capacity **downward**:

```python
dp = [0] * (W + 1)
for c, v in zip(cost, value):
    for w in range(W, c - 1, -1):               # downward: dp[w - c] is still last row's value
        dp[w] = max(dp[w], dp[w - c] + v)
```

Going downward guarantees `dp[w - cost[i]]` hasn't been updated for item `i` yet, so each item is used at most once.

## Unbounded knapsack

If each item can be taken **any number of times** (coins of each denomination, repeatable products), loop the capacity
**upward**: then `dp[w - cost[i]]` may already include item `i`, allowing repeats.

```python
for c, v in zip(cost, value):
    for w in range(c, W + 1):                   # upward: an item may be reused
        dp[w] = max(dp[w], dp[w - c] + v)
```

The direction of one loop is the entire difference between "at most once" and "any number of times".

## Subset sum

"Can some subset of these numbers add up to exactly T?" is a knapsack where values don't matter: `dp[t]` is `true` if
sum `t` is reachable.

```python
can = [False] * (T + 1)
can[0] = True
for x in nums:
    for t in range(T, x - 1, -1):
        can[t] = can[t] or can[t - x]
# (a fast Python trick for the same thing: keep a bitmask int, reach |= reach << x)
```

## Pseudo-polynomial time

The table has $n \times W$ cells, so the cost is $O(nW)$. That looks polynomial, but $W$ is a **number**, not an input
size: a capacity of $10^{12}$ fits in a few bytes yet makes the table impossibly large. Knapsack is in fact NP-hard;
this DP is fast only when the capacity is small. Always check the capacity in the constraints.

> [!question]- Capacity 5, items (cost 2, value 3), (3, 4), (4, 5). What is the best value?
> 7: take the first two items (cost 5). The third alone gives only 5.

## Key takeaways

- 0/1 knapsack: `dp[i][w] = max(skip, take)`; greedy by ratio fails.
- One-row version: loop capacity downward so each item is used once.
- Unbounded knapsack: loop capacity upward so items can repeat.
- Subset sum is knapsack with booleans.
- $O(nW)$ is pseudo-polynomial: fine for small capacities, hopeless for huge ones.
