## Intuition

The cheapest route may use too many layovers, so we need cheapest prices **subject to a flight count**. Bellman-Ford
relaxation naturally counts edges: if each round only extends the trips found in the previous round by one flight, then after
`r` rounds we have the cheapest price with at most `r` flights.

## Algorithm

1. `price[from_] = 0`, every other airport infinity.
2. Repeat `max_stops + 1` times: copy `price` into `next`; for every flight `a → b`, try `price[a] + cost` against `next[b]`;
   then replace `price` with `next`.
3. Return `price[to]`, or `-1` if it is still infinite.

## Why it's correct

Invariant: after round `r`, `price[v]` is the cheapest price of any trip from `from_` to `v` with at most `r` flights. It holds
before the first round (`r = 0`: only `from_` itself, at price 0). A trip with at most `r + 1` flights is either a trip with at
most `r` flights (kept by copying) or one of those extended by a final flight `a → v` (considered in the relaxation). Reading
from the copy of the previous round guarantees no trip gains two flights in one round. After `max_stops + 1` rounds the
invariant gives the answer.

## Complexity

- Time: $O((\text{max_stops} + 1) \cdot (m + n))$, at most about $10^7$.
- Space: $O(n)$.

## Common mistakes

Running Dijkstra on airports alone (it may discard the only route within the limit). Relaxing in place without a copy, which
lets one round use several flights. Running `max_stops` rounds instead of `max_stops + 1`.

```python
def cheapest_trip(n: int, flights: list[list[int]], from_: int, to: int, max_stops: int) -> int:
    INF = float("inf")
    price = [INF] * n  # cheapest price using at most r flights after round r
    price[from_] = 0
    for _ in range(max_stops + 1):  # max_stops + 1 flights at most
        nxt = price[:]  # extend only last round's trips by one flight
        for a, b, cost in flights:
            if price[a] + cost < nxt[b]:
                nxt[b] = price[a] + cost
        price = nxt
    return -1 if price[to] == INF else price[to]
```
