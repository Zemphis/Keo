## Intuition

The cheapest route may use too many layovers, so we need cheapest prices **subject to a flight count**. Bellman-Ford
relaxation naturally counts edges: if each round only extends the trips found in the previous round by one flight, then after
`r` rounds we have the cheapest price with at most `r` flights.

## Algorithm

1. `price[from] = 0`, every other airport infinity.
2. Repeat `maxStops + 1` times: copy `price` into `next`; for every flight `a → b`, try `price[a] + cost` against `next[b]`;
   then replace `price` with `next`.
3. Return `price[to]`, or `-1` if it is still infinite.

## Why it's correct

Invariant: after round `r`, `price[v]` is the cheapest price of any trip from `from` to `v` with at most `r` flights. It holds
before the first round (`r = 0`: only `from` itself, at price 0). A trip with at most `r + 1` flights is either a trip with at
most `r` flights (kept by copying) or one of those extended by a final flight `a → v` (considered in the relaxation). Reading
from the copy of the previous round guarantees no trip gains two flights in one round. After `maxStops + 1` rounds the
invariant gives the answer.

## Complexity

- Time: $O((\text{maxStops} + 1) \cdot (m + n))$, at most about $10^7$.
- Space: $O(n)$.

## Common mistakes

Running Dijkstra on airports alone (it may discard the only route within the limit). Relaxing in place without a copy, which
lets one round use several flights. Running `maxStops` rounds instead of `maxStops + 1`.

```cpp
long long cheapestTrip(int n, const vector<vector<int>>& flights, int from, int to, int maxStops) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> price(n, INF);
    price[from] = 0;
    for (int round = 0; round <= maxStops; round++) {
        vector<long long> next = price;
        for (const auto& f : flights) {
            int a = f[0], b = f[1];
            if (price[a] < INF && price[a] + f[2] < next[b]) next[b] = price[a] + f[2];
        }
        price.swap(next);
    }
    return price[to] >= INF ? -1 : price[to];
}
```
