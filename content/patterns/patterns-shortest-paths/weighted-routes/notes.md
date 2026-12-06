---
id: weighted-routes
version: 1
---

# Cheapest routes

When connections have different costs (travel times, latencies, prices), the fewest hops is no longer the cheapest route.
Dijkstra's algorithm computes the cheapest cost from one source to **every** node at once, and many questions are a small
step on top of that distance array.

## Dijkstra recap

```cpp
std::vector<long long> dist(n, LLONG_MAX);
using Item = std::pair<long long, int>;                       // {distance, node}
std::priority_queue<Item, std::vector<Item>, std::greater<Item>> pq;
dist[src] = 0;
pq.push({0, src});
while (!pq.empty()) {
    auto [d, u] = pq.top(); pq.pop();
    if (d > dist[u]) continue;                                // stale entry
    for (auto [v, w] : adj[u])
        if (d + w < dist[v]) { dist[v] = d + w; pq.push({dist[v], v}); }
}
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

Keep `LLONG_MAX` (or a large sentinel) for unreachable nodes and check for it before using a distance; never add to it
(overflow). Return whatever the problem specifies, often −1.

## Overflow

Distances add up along long paths: $10^5$ edges of weight $10^9$ give $10^{14}$. Use `long long` for `dist` and for the
priority queue.

> [!question]- Signals: 0 → 1 (2 ms), 0 → 2 (9 ms), 1 → 2 (3 ms), 2 → 3 (1 ms). From 0, when has the signal reached both 2 and 3?
> At 6 ms: node 2 at 5 ms (0 → 1 → 2), node 3 at 6 ms.

## Key takeaways

- One Dijkstra run gives the cheapest cost from the source to every node.
- Many questions are a max, min or count over that distance array.
- Respect edge direction: one-way links get one adjacency entry.
- Treat unreachable distances specially; use `long long` throughout.
