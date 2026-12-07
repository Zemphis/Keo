## Intuition

Each station receives the alert at its earliest possible time, which is the shortest-path distance from the source when
delays are edge weights. All stations receive it in parallel, so the moment the last one is reached is the largest of their
distances.

## Algorithm

1. Build one-way adjacency lists.
2. Run Dijkstra from `source` .
3. If any listed station is unreachable, return `-1`; otherwise return the maximum distance among them.

## Why it's correct

Relays forward immediately along every link, so the alert reaches each relay at the earliest time along any path, which is
the shortest-path distance (delays are non-negative, so Dijkstra applies). The last listed station to be reached determines
when all of them have the alert.

## Complexity

- Time: $O((n + m) \log n)$.
- Space: $O(n + m)$.

## Common mistakes

Adding links in both directions. Taking the maximum over all relays instead of just the listed stations.

```python
import heapq


def alert_time(n: int, links: list[list[int]], source: int, stations: list[int]) -> int:
    adj = [[] for _ in range(n)]  # one-way: a -> (b, delay)
    for a, b, delay in links:
        adj[a].append((b, delay))
    INF = float("inf")
    dist = [INF] * n
    dist[source] = 0
    heap = [(0, source)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:  # stale entry
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    last = 0
    for s in stations:
        if dist[s] == INF:  # never reached
            return -1
        last = max(last, dist[s])
    return last
```
