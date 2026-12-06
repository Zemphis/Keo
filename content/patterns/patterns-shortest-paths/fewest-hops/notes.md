---
id: fewest-hops
version: 1
---

# Fewest hops

When every connection counts the same (one hop between friends, one transfer between stations, one jump between routers),
the shortest route is the one with the fewest edges, and breadth-first search finds it in linear time. No priority queue,
no weights: just layers.

## From an edge list to BFS

Graphs usually arrive as an edge list. Build adjacency lists (both directions for undirected links), then BFS from the
source:

```cpp
int fewestHops(int n, const std::vector<std::vector<int>>& links, int src, int dst) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& l : links) {
        adj[l[0]].push_back(l[1]);
        adj[l[1]].push_back(l[0]);      // two-way link
    }
    std::vector<int> dist(n, -1);
    std::queue<int> q;
    dist[src] = 0;
    q.push(src);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        if (u == dst) return dist[u];   // optional early exit
        for (int v : adj[u])
            if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
    }
    return dist[dst];                   // -1 if never reached
}
```

`dist` doubles as the visited set: `-1` means "not reached yet".

## Why BFS gives the fewest hops

BFS dequeues all nodes at distance `d` before any node at distance `d + 1`, because nodes at distance `d + 1` are only
discovered from nodes at distance `d`. So when a node is first discovered, it is through a route with the fewest possible
edges. Exiting as soon as the destination is popped (or even pushed) is safe.

## Edge cases

- `src == dst`: the answer is 0, before any edge is used.
- **Unreachable** destination: `dist[dst]` stays −1.
- **Self-loops and repeated links**: harmless; the visited check ignores them.
- **Directed** links: add only one direction. Read the statement.

## Recovering the route

Store `parent[v] = u` when `v` is discovered. Walking `parent` from `dst` back to `src` and reversing gives one shortest
route.

## Cost

$O(V + E)$ time and space. Dijkstra would also work but adds a log factor for no benefit when all edges cost the same.

> [!question]- Links 0-1, 1-2, 0-3, 3-4, 4-2. Fewest hops from 0 to 2?
> 2, via 0 → 1 → 2. The other route, 0 → 3 → 4 → 2, takes 3.

## Key takeaways

- Equal-cost edges: BFS from the source gives the fewest hops to every node.
- Build adjacency from the edge list, both directions for two-way links.
- `dist = -1` marks unvisited; the first discovery is a shortest route.
- Handle `src == dst` and unreachable nodes; store parents to rebuild the route.
- $O(V + E)$; Dijkstra is unnecessary when weights are equal.
