## Intuition

Unlimited boxes of each type and an exact total make this an unbounded knapsack. Think about the last box in a packing: if it
is of type `i`, the rest is a packing of `volume - sizes[i]` litres, which should itself be as cheap as possible.

## The DP

- **State**: `best[v]` = cheapest exact packing of `v` litres, or impossible.
- **Transition**: `best[v] = min over i with sizes[i] <= v and best[v - sizes[i]] possible of best[v - sizes[i]] + costs[i]`.
- **Base**: `best[0] = 0`. **Order**: increasing `v`. **Answer**: `best[volume]`, or −1 if impossible.

## Why it's correct

Every exact packing of `v > 0` litres has a last box of some type `i`; removing it leaves an exact packing of `v - sizes[i]`.
The cheapest packing of `v` therefore combines one box with the cheapest packing of the remainder, for the best choice of `i`.
Filling `v` upward makes every remainder final before it's used, and boxes may repeat because the same type can be the last
box of the remainder too.

## Complexity

- Time: $O(\text{volume} \cdot k)$, at most $10^6$.
- Space: $O(\text{volume})$.

## Common mistakes

Initialising impossible totals to 0, which treats them as free. Looping
`v` downward, which allows each box type only once (0/1 knapsack).

```python
def cheapest_packing(sizes: list[int], costs: list[int], volume: int) -> int:
    INF = float("inf")
    best = [INF] * (volume + 1)  # best[v] = cheapest exact packing of v litres
    best[0] = 0
    boxes = list(zip(sizes, costs))
    for v in range(1, volume + 1):
        for size, cost in boxes:
            if size <= v and best[v - size] + cost < best[v]:  # last box is of this type
                best[v] = best[v - size] + cost
    return -1 if best[volume] == INF else best[volume]
```
