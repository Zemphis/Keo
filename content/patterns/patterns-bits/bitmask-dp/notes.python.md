---
id: bitmask-dp
version: 1
---

# Bitmask DP

Some problems ask for the best way to **assign** or **order** a small number of items: give each of n workers a distinct job,
visit n places in the best order, split n items into groups. Trying all $n!$ orders is hopeless beyond about 10, but the
future often depends only on **which** items are already used, not on the order they were used in. That set fits in a mask,
and there are only $2^n$ masks.

## Assignment: dp[mask]

Assign workers `0, 1, 2, …` in order. After `k` workers have been assigned, the set of jobs taken is a mask with `k` bits set,
so `k = popcount(mask)` is implied. Then

$$dp[\text{mask} \cup \{j\}] = \min\big(dp[\text{mask} \cup \{j\}],\ dp[\text{mask}] + \text{cost}[k][j]\big) \quad \text{for each job } j \notin \text{mask}.$$

```python
INF = float("inf")
dp = [INF] * (1 << n)
dp[0] = 0
for mask in range(1 << n):
    if dp[mask] == INF:
        continue
    k = mask.bit_count()                      # next worker to assign
    if k == n:
        continue
    for j in range(n):
        if not mask >> j & 1:
            nxt = mask | 1 << j
            dp[nxt] = min(dp[nxt], dp[mask] + cost[k][j])
# answer: dp[(1 << n) - 1]
```

$O(2^n \cdot n)$: for $n = 16$, about a million operations, around a second of Python.

## Ordering: dp[mask][last]

When the cost of the next step depends on the **previous** item (travel between places), the state needs the last item too:
`dp[mask][last]` = best cost to visit exactly `mask`, ending at `last`. Each step extends by one unvisited item. That's
$O(2^n \cdot n^2)$, practical in Python up to about 14 or 15.

## Why increasing order works

Every transition sets one more bit, so it goes from a mask to a numerically **larger** mask. Looping `mask` from 0 upward
therefore finalises each mask before anything reads it. This "push" style (update the successors) is natural here; the "pull"
style (`dp[mask] = min over j in mask of dp[mask without j] + …`) works equally well.

## Recognising it

- n is tiny (at most about 20) while a greedy or polynomial approach seems hopeless.
- The words "assign each … to a different …", "visit every … exactly once", "order the … to minimise".
- The value of the future depends only on which items remain, plus perhaps the last one.

> [!question]- With n = 3 jobs and jobs {0, 2} already taken, which worker gets the next job?
> Worker 2: two bits are set, so workers 0 and 1 are assigned.

## Key takeaways

- When only the set of used items matters, index the DP by a mask: 2^n states instead of n! orders.
- In assignment problems, the next worker is popcount(mask), so it needs no index of its own.
- Add `last` to the state when costs depend on the previous item: O(2^n · n^2).
- Loop masks in increasing order; each transition only adds bits.
