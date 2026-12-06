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

Initialising impossible totals to 0, which treats them as free. Adding a cost to the `LLONG_MAX` sentinel (overflow). Looping
`v` downward, which allows each box type only once (0/1 knapsack). Using `int`: costs reach $10^9$ per box and $10^4$ boxes.

```cpp
long long cheapestPacking(const vector<int>& sizes, const vector<int>& costs, int volume) {
    const long long IMPOSSIBLE = LLONG_MAX;
    vector<long long> best(volume + 1, IMPOSSIBLE);
    best[0] = 0;
    for (int v = 1; v <= volume; v++)
        for (size_t i = 0; i < sizes.size(); i++) {
            if (sizes[i] > v || best[v - sizes[i]] == IMPOSSIBLE) continue;
            best[v] = min(best[v], best[v - sizes[i]] + costs[i]);
        }
    return best[volume] == IMPOSSIBLE ? -1 : best[volume];
}
```
