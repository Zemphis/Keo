## Intuition

Merging the lightest neighbours first is tempting but wrong in general: the order changes which piles get re-paid in later
merges. Instead, look at the **last** merge. It joins a pile built from some left range `l..k` with a pile built from the right
range `k+1..r`, and those two ranges were built independently. The last merge always costs the total weight of `l..r`,
whatever happened before.

## The DP

- **State**: `cost[l][r]` = minimum cost to merge piles `l..r` into one pile.
- **Transition**: `cost[l][r] = min over l ≤ k < r of (cost[l][k] + cost[k+1][r]) + weight(l, r)`, with `weight` from prefix
  sums.
- **Base**: `cost[i][i] = 0`. **Order**: by increasing length `r - l + 1`. **Answer**: `cost[0][n-1]`.

## Why it's correct

Merges only combine adjacent piles, so every pile ever formed covers a contiguous range of the original piles. The final merge
on `l..r` combines two such piles, covering `l..k` and `k+1..r` for some `k`; everything before it is a merging of the left
range plus a merging of the right range, which don't interact, so their costs add and each is at best `cost[l][k]` and
`cost[k+1][r]`. Trying all `k` covers every possible final merge. Shorter ranges are filled first.

## Complexity

- Time: $O(n^3)$, about $1.7 \times 10^5$ steps for $n = 100$.
- Space: $O(n^2)$.

## Common mistakes

Filling `l` upward with `r` inside, which reads
unfilled cells. Trying a greedy "merge the lightest adjacent pair": on `[7, 3, 5, 7]` it merges 3 and 5 first and pays 45,
while merging 7 and 3, then 5 and 7, then the two results pays 44.

```python
def min_merge_cost(piles: list[int]) -> int:
    n = len(piles)
    pre = [0] * (n + 1)  # pre[i] = total weight of piles[:i]
    for i, p in enumerate(piles):
        pre[i + 1] = pre[i] + p
    # cost[l][r]: cheapest way to merge piles l..r into a single pile
    cost = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for l in range(n - length + 1):
            r = l + length - 1
            row = cost[l]
            # The last merge joins l..k with k+1..r.
            best = min(row[k] + cost[k + 1][r] for k in range(l, r))
            row[r] = best + pre[r + 1] - pre[l]
    return cost[0][n - 1]
```
