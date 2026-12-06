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

Using `int` distances: a route through $10^5$ roads at $10^9$ each needs `long long`. Adding the road in both directions
(roads are one-way). Forgetting the stale-entry check, which still gives correct answers but can be much slower.

```cpp
long long cheapestRoute(int n, const vector<vector<int>>& roads, int src, int dst) {
    vector<vector<pair<int, int>>> adj(n);
    for (const auto& r : roads) adj[r[0]].push_back({r[1], r[2]});
    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF);
    using Item = pair<long long, int>;
    priority_queue<Item, vector<Item>, greater<Item>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;
        if (u == dst) break;
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
    }
    return dist[dst] == INF ? -1 : dist[dst];
}
```
