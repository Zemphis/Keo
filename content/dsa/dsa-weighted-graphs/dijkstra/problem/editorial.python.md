## Intuition

Single source, non-negative tolls, cheapest total: that is Dijkstra's algorithm. Repeatedly finalise the town with the
smallest known cost and relax the roads leaving it.

## Algorithm

1. Build adjacency lists `a → (b, toll)` (one-way roads, so only one direction).
2. Set `dist[src] = 0`, everything else to infinity, and push `{0, src}` into a min-heap.
3. Pop the smallest entry; skip it if stale; stop early if it is `dst`; otherwise relax every outgoing road.
4. Return `dist[dst]`, or `-1` if it is still infinity.

## Why it's correct

With non-negative tolls, the first time a town is popped with its current distance, no cheaper route to it exists: any
alternative would pass through a town that is already at least as expensive. Parallel roads are handled naturally (each
is relaxed separately), and self-loops never improve a distance because tolls are non-negative.

## Complexity

- Time: $O((n + m) \log n)$ for $m$ roads.
- Space: $O(n + m)$.

## Common mistakes

Adding the road in both directions
(roads are one-way). Forgetting the stale-entry check, which still gives correct answers but can be much slower.

```python
import heapq


def cheapest_route(n: int, roads: list[list[int]], src: int, dst: int) -> int:
    adj = [[] for _ in range(n)]  # adj[a] = [(b, toll), ...]
    for a, b, toll in roads:
        adj[a].append((b, toll))
    dist = [None] * n
    dist[src] = 0
    heap = [(0, src)]  # (distance, town)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:  # stale entry
            continue
        if u == dst:  # dst's distance is final once popped
            break
        for v, w in adj[u]:
            if dist[v] is None or d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return -1 if dist[dst] is None else dist[dst]
```
