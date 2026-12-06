---
id: bipartite-graphs
version: 1
---

# Bipartite graphs

A graph is **bipartite** when its vertices can be split into two groups so that every edge goes **between** the
groups, never inside one. Many "split into two teams so that no two rivals are together" problems are exactly this
question, and it has a clean linear-time answer.

## Two equivalent views

1. **Two-colouring**: colour every vertex black or white so that every edge joins two different colours.
2. **No odd cycles**: the graph contains no cycle of odd length.

Why they match, informally: walking around any cycle, the colours must alternate, so you return to the start's colour
only after an even number of steps. An odd cycle (like a triangle) makes a valid colouring impossible. Conversely, if
there are no odd cycles, the colouring produced by BFS below never runs into a conflict.

Examples: any tree is bipartite (colour by depth parity); an even cycle is bipartite; a triangle is not; a grid graph
is bipartite (colour like a chessboard).

## Testing by BFS colouring

Pick an uncoloured vertex, give it colour 0, and BFS outward giving each newly found neighbour the opposite colour. If
you ever see an edge whose two ends already have the **same** colour, the graph is not bipartite.

```cpp
bool isBipartite(int n, const std::vector<std::vector<int>>& adj) {
    std::vector<int> color(n, -1);
    for (int s = 0; s < n; s++) {
        if (color[s] != -1) continue;           // each component separately
        color[s] = 0;
        std::queue<int> q;
        q.push(s);
        while (!q.empty()) {
            int u = q.front(); q.pop();
            for (int v : adj[u]) {
                if (color[v] == -1) { color[v] = 1 - color[u]; q.push(v); }
                else if (color[v] == color[u]) return false;   // conflict: odd cycle
            }
        }
    }
    return true;
}
```

Two details matter:

- **Every component**: a graph can be disconnected. Starting from vertex 0 alone would miss conflicts in other
  components, so loop over all vertices.
- The choice of colour for each component's first vertex is free: flipping a whole component's colours is still valid.

DFS works just as well. Cost: $O(V + E)$.

## Using the result

If the test succeeds, `color` **is** a valid split: group 0 and group 1. If it fails, the conflicting edge lies on an odd
cycle, which you could recover by following BFS parents from both endpoints.

> [!tip] Recognising it
> Phrases like "two groups", "two shifts", "two teams", "no two people who dislike each other together", "can the map
> be coloured with two colours" all point to a bipartite check.

Bipartite graphs also matter beyond the test: matching problems (assigning workers to jobs, students to projects) are
usually stated on bipartite graphs, where efficient matching algorithms exist.

> [!question]- Is a cycle of 5 vertices bipartite?
> No. Alternating colours around 5 vertices returns to the start with the wrong colour: 5 is odd.

## Key takeaways

- Bipartite = vertices split into two groups with every edge crossing = two-colourable = no odd cycle.
- Test by BFS/DFS colouring, giving neighbours the opposite colour; a same-colour edge means not bipartite.
- Run the colouring from every uncoloured vertex so all components are checked.
- $O(V + E)$; the colours themselves are a valid split.
- Trees, even cycles and grids are bipartite; triangles and odd cycles are not.
