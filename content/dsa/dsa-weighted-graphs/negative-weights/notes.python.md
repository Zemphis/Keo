---
id: negative-weights
version: 1
---

# Negative weights and Bellman-Ford

Dijkstra breaks when an edge weight is negative, yet negative weights appear naturally: refunds, rewards, gaining
altitude energy, currency exchange in log space. **Bellman-Ford** handles them, detects the situation where "shortest" no
longer makes sense (a negative cycle), and its round structure solves a second common question: the cheapest path using
**at most k edges**.

## Relaxation, repeated

Bellman-Ford uses the same relaxation step as Dijkstra, but instead of choosing an order cleverly it simply relaxes
**every edge**, $V - 1$ times:

```python
INF = float("inf")
dist = [INF] * n
dist[src] = 0
for _ in range(n - 1):
    changed = False
    for u, v, w in edges:
        if dist[u] != INF and dist[u] + w < dist[v]:
            dist[v] = dist[u] + w
            changed = True
    if not changed:                  # nothing improved: already final
        break
```

**Why $V - 1$ rounds are enough.** If there is no negative cycle, some shortest path to each vertex is simple, so it
has at most $V - 1$ edges. After round $k$, every vertex whose shortest path uses at most $k$ edges has its correct
distance (each round extends correct paths by at least one more edge). So after $V - 1$ rounds, all are correct.

Cost: $O(V \cdot E)$, much slower than Dijkstra's $O((V + E) \log V)$, so use it only when you need it.

The `dist[u] != INF` check matters in languages that use a large number as "infinity": adding a negative weight to
it would create a fake finite distance. Python's `float("inf")` stays infinite, but the check still skips useless work.

## Negative cycles

If a cycle's total weight is negative, going around it again and again makes paths through it arbitrarily cheap: no
shortest path exists. Detect it with **one more round**: if any edge can still be relaxed after $V - 1$ rounds, a
negative cycle is reachable from the source.

```python
for u, v, w in edges:
    if dist[u] != INF and dist[u] + w < dist[v]:
        return True                  # negative cycle
```

Applications: detecting arbitrage in currency exchange (take $-\log$ of each rate; a profitable loop is a negative
cycle).

## At most k edges

"Cheapest flight with at most k stops" limits the number of edges, which plain Dijkstra ignores. Run **k rounds** of
relaxation, but relax from a **copy** of the previous round's distances:

```python
dist = [INF] * n
dist[src] = 0
for _ in range(k):
    nxt = dist[:]                    # relax from last round's values only
    for u, v, w in edges:
        if dist[u] != INF and dist[u] + w < nxt[v]:
            nxt[v] = dist[u] + w
    dist = nxt
# dist[v] = cheapest path to v using at most k edges
```

Without the copy, a single round could chain several edges together and exceed the limit.

## All pairs: Floyd-Warshall

For shortest paths between **every** pair on a small graph ($V$ up to a few hundred), Floyd-Warshall is three nested
loops over a distance matrix, allowing negative edges (but not negative cycles):

```python
for k in range(n):                   # k must be the OUTER loop
    dk = d[k]
    for i in range(n):
        dik = d[i][k]
        if dik == INF:
            continue
        row = d[i]
        for j in range(n):
            if dik + dk[j] < row[j]:
                row[j] = dik + dk[j]
```

After processing `k`, `d[i][j]` is the shortest path whose intermediate vertices are among `0..k`. A negative `d[i][i]`
afterwards reveals a negative cycle. Cost: $O(V^3)$.

## Which algorithm?

| Situation                             | Algorithm       | Cost                 |
| ------------------------------------- | --------------- | -------------------- |
| Unweighted                            | BFS             | $O(V + E)$           |
| Weights 0 or 1                        | 0-1 BFS (deque) | $O(V + E)$           |
| Non-negative weights, one source      | Dijkstra        | $O((V + E) \log V)$  |
| Negative weights, or a limit on edges | Bellman-Ford    | $O(V E)$ or $O(k E)$ |
| All pairs, small graph                | Floyd-Warshall  | $O(V^3)$             |

> [!question]- Why must Floyd-Warshall's k loop be the outermost?
> Each step builds on paths that use only intermediate vertices `0..k-1`. With `k` inside, `d[i][k]` and `d[k][j]` may
> not be final yet when they are used.

## Key takeaways

- Bellman-Ford relaxes every edge $V - 1$ times; it handles negative weights in $O(VE)$.
- A shortest simple path has at most $V - 1$ edges, which is why $V - 1$ rounds suffice.
- One extra round that still improves something means a reachable negative cycle.
- k rounds, each relaxing from a copy of the previous distances, give cheapest paths with at most k edges.
- Floyd-Warshall gives all pairs in $O(V^3)$ with `k` as the outer loop.
