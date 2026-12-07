---
id: weighted-routes
version: 1
---

# Cheapest routes

When connections have different costs (travel times, latencies, prices), the fewest hops is no longer the cheapest route.
Dijkstra's algorithm computes the cheapest cost from one source to **every** node at once, and many questions are a small
step on top of that distance array.

## Dijkstra recap

```python
import heapq

dist = [float("inf")] * n
dist[src] = 0
pq = [(0, src)]                                   # (distance, node)
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue                                  # stale entry
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))
```

Requirements: non-negative weights. Cost: $O((V + E) \log V)$.

## Questions built on the distance array

| Question                                     | Answer from `dist`                       |
| -------------------------------------------- | ---------------------------------------- |
| cheapest cost to one target                  | `dist[t]` (or "unreachable")             |
| time for a broadcast to reach **every** node | `max(dist)`, or −1 if any is unreachable |
| time to reach a **set** of nodes             | max of `dist` over that set              |
| how many nodes are within budget B           | count of `dist[v] <= B`                  |
| which target is nearest                      | the target with the smallest `dist`      |

Running Dijkstra once and reading many answers is far cheaper than one search per target.

## Directed or not

Signal links, one-way streets and flights are **directed**: add only `u → v`. Roads usually go both ways: add both. Getting
this wrong is the most common bug in these problems, and it changes answers silently.

## Unreachable nodes

Keep `float("inf")` for unreachable nodes and check for it before using a distance: printed as-is it shows up as `inf`.
Return whatever the problem specifies, often −1.

## Big distances

Distances add up along long paths: $10^5$ edges of weight $10^9$ give $10^{14}$. Python integers hold that exactly;
just keep the sums in integers (the only float is the `inf` sentinel).

> [!question]- Signals: 0 → 1 (2 ms), 0 → 2 (9 ms), 1 → 2 (3 ms), 2 → 3 (1 ms). From 0, when has the signal reached both 2 and 3?
> At 6 ms: node 2 at 5 ms (0 → 1 → 2), node 3 at 6 ms.

## Key takeaways

- One Dijkstra run gives the cheapest cost from the source to every node.
- Many questions are a max, min or count over that distance array.
- Respect edge direction: one-way links get one adjacency entry.
- Treat unreachable distances specially.
