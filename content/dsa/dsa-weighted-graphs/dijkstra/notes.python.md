---
id: dijkstra
version: 1
---

# Dijkstra's algorithm

BFS finds shortest paths when every edge counts as one step. Real graphs have weights: road lengths, travel times,
costs. **Dijkstra's algorithm** finds the cheapest path from one source to every vertex, as long as no edge weight is
negative. It is BFS with a priority queue in place of the plain queue.

## The greedy idea

Keep a tentative distance `dist[v]` for every vertex (0 for the source, infinity elsewhere). Repeatedly take the
**unfinished vertex with the smallest tentative distance** and declare its distance final. Then **relax** its edges: for
each edge `u → v` with weight `w`, if `dist[u] + w < dist[v]`, a shorter path to `v` has been found.

**Why the smallest one is final.** Suppose `u` has the smallest tentative distance among unfinished vertices. Any other
path to `u` must leave the finished set at some unfinished vertex `x`, which already costs at least `dist[u]`; with no
negative edges, the rest of that path can only add to it. So nothing can beat `dist[u]`.

## Implementation with a priority queue

```python
import heapq


def dijkstra(n: int, adj: list[list[tuple[int, int]]], src: int) -> list[float]:
    INF = float("inf")
    dist = [INF] * n
    dist[src] = 0
    pq = [(0, src)]                         # (distance, vertex)
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:                     # stale entry: u was improved since
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    return dist
```

Details that matter:

- **Min-heap of (distance, vertex)** tuples: `heapq` is a min-heap, so the smallest distance comes out first. Putting
  the distance first makes tuples compare by it.
- **Stale entries**: `heapq` can't decrease a key, so when a distance improves we push a new tuple and leave the old
  one. When an old tuple is popped, `d > dist[u]` identifies it and it is skipped.
- **Unreachable vertices** keep `float("inf")`; convert to `-1` (or whatever the problem asks) at the end. Python ints
  never overflow, so long paths with large weights need no special type.

Cost: $O((V + E) \log V)$. Each edge can push one entry, and each push or pop is logarithmic.

## Rebuilding the path

Store `parent[v] = u` whenever `dist[v]` improves through `u`. Afterwards, follow `parent` from the target back to the
source and reverse the list.

## Negative edges break it

With a negative edge, a vertex declared final could later be reached more cheaply through that edge, and the greedy
argument above fails. Example: `A → B` costs 2, `A → C` costs 5, `C → B` costs −4. Dijkstra finalises `B` at 2, but the
path A → C → B costs 1. Use Bellman-Ford when weights can be negative.

> [!tip] Recognising it
> Single source, non-negative weights, "cheapest", "fastest", "minimum total cost": Dijkstra. All weights equal: plain
> BFS is simpler and faster.

> [!question]- Why can Dijkstra stop as soon as it pops the target vertex?
> When a vertex is popped with a non-stale distance, that distance is final, so the target's answer can't change.

## Key takeaways

- Dijkstra: repeatedly finalise the closest unfinished vertex and relax its edges; requires non-negative weights.
- Use a min-heap of `(distance, vertex)` tuples and skip stale entries with `if d > dist[u]: continue`.
- $O((V + E) \log V)$.
- Keep a `parent` list to rebuild the path.
- One negative edge can make it wrong; use Bellman-Ford instead.
