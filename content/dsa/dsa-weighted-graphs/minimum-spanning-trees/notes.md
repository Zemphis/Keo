---
id: minimum-spanning-trees
version: 1
---

# Minimum spanning trees

You need to connect a set of sites (houses to a power grid, offices with fibre, towns with roads) as cheaply as
possible, and any route between two sites is fine as long as everything is connected. The cheapest way to connect
everything is a **minimum spanning tree** (MST): a subset of edges that connects all vertices, has no cycles, and has
the smallest total weight.

## Spanning trees

A **spanning tree** of a connected undirected graph includes every vertex and exactly $V - 1$ edges, with no cycle. A
graph can have many; the MST is one with minimum total weight. (If the graph is disconnected, no spanning tree exists.)

Note the difference from shortest paths: an MST minimises the **total** cost of the network, not the distance between
any particular pair.

## The cut property

Split the vertices into two non-empty groups, any way you like. Among the edges crossing between the groups, the
**cheapest one is safe**: some MST contains it.

Why, informally: take an MST that doesn't use that cheapest crossing edge `e`. Adding `e` creates a cycle, and that cycle
must cross the split somewhere else, through some edge `f` that is at least as expensive. Swapping `f` for `e` keeps
everything connected and doesn't raise the cost. (An exchange argument again.)

Both classic algorithms are greedy rules that only ever add safe edges.

## Kruskal's algorithm

Sort all edges by weight. Go through them cheapest first, and add an edge unless it would create a cycle, which
union-find checks in nearly constant time.

```cpp
long long kruskal(int n, std::vector<std::vector<int>> edges) {   // edges: {u, v, w}
    std::sort(edges.begin(), edges.end(), [](auto& a, auto& b) { return a[2] < b[2]; });
    DSU dsu(n);                                   // union-find with unite() returning false on a cycle
    long long total = 0;
    int used = 0;
    for (auto& e : edges)
        if (dsu.unite(e[0], e[1])) { total += e[2]; used++; }
    return used == n - 1 ? total : -1;            // -1: the graph is disconnected
}
```

Each accepted edge connects two different components, so it is the cheapest edge crossing the cut between that
component and the rest: safe. Cost: $O(E \log E)$ for sorting.

## Prim's algorithm

Grow a single tree from any start vertex. Repeatedly add the cheapest edge connecting the tree to a vertex outside it,
using a min-heap of candidate edges (it looks a lot like Dijkstra, but the key is the edge weight, not a path
distance). Cost: $O(E \log V)$. Prim suits dense graphs stored as adjacency lists; Kruskal suits edge lists.

## Uses beyond networks

- **Clustering**: build the MST and delete its $k - 1$ most expensive edges; the $k$ remaining pieces are clusters with
  the largest possible minimum separation.
- Approximating harder problems (a 2-approximation for metric travelling salesperson starts from an MST).
- The bottleneck (heaviest edge) on the MST path between two vertices is the smallest possible bottleneck over all
  paths between them.

> [!question]- Edges A-B 1, B-C 4, A-C 3, C-D 2, B-D 5. What is the MST weight?
> 6: take A-B (1), C-D (2), A-C (3); B-C (4) and B-D (5) would close cycles.

## Key takeaways

- An MST connects all vertices with $V - 1$ edges, no cycles, minimum total weight; none exists for a disconnected graph.
- Cut property: the cheapest edge crossing any split of the vertices is safe to take.
- Kruskal: sort edges, add each unless union-find says it closes a cycle; $O(E \log E)$.
- Prim: grow one tree with a min-heap of crossing edges; $O(E \log V)$.
- MST minimises the total network cost, not pairwise distances; it also powers clustering.
