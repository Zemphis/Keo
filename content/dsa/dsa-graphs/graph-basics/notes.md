---
id: graph-basics
version: 1
---

# Graph representations

A **graph** is a set of **vertices** (nodes) connected by **edges**. Road maps, social networks, course prerequisites,
web links, and the cells of a maze are all graphs. Before running any graph algorithm you have to turn the input into a
representation you can traverse, and that choice affects both speed and memory.

## Vocabulary

- **Undirected** edges go both ways (friendship); **directed** edges go one way (follows, "A before B").
- **Weighted** edges carry a number (distance, cost, time).
- **Degree**: number of edges at a vertex; in directed graphs, **in-degree** (edges coming in) and **out-degree**.
- **Path**: a sequence of vertices joined by edges. **Cycle**: a path that returns to its start.
- **Connected** (undirected): every vertex can reach every other. A **connected component** is a maximal connected
  piece.
- A **tree** is a connected graph with no cycles; it has exactly $n - 1$ edges. A **DAG** is a directed graph with no
  directed cycle.

Sizes are written $V$ (vertices) and $E$ (edges). A simple graph has at most $V(V-1)/2$ undirected edges; **sparse**
graphs have $E$ close to $V$, **dense** graphs close to $V^2$.

## Edge list

The simplest form, and how problems usually give you a graph: a list of pairs (or triples with weights).

```cpp
std::vector<std::vector<int>> edges = {{0, 1}, {1, 2}, {0, 2}};   // undirected
```

Good for algorithms that process edges one by one (union-find, Kruskal, Bellman-Ford). Bad for "what are the neighbours
of v?", which needs a scan of all edges.

## Adjacency list

For each vertex, the list of its neighbours. This is the default for traversal:

```cpp
std::vector<std::vector<int>> adj(n);
for (const auto& e : edges) {
    adj[e[0]].push_back(e[1]);
    adj[e[1]].push_back(e[0]);   // omit this line for a directed graph
}
// weighted: std::vector<std::vector<std::pair<int, int>>> adj(n); adj[u].push_back({v, w});
```

Space $O(V + E)$; iterating over a vertex's neighbours is $O(\text{degree})$, so a full traversal is $O(V + E)$.
Checking whether a specific edge (u, v) exists costs $O(\text{degree}(u))$.

## Adjacency matrix

A $V \times V$ table where `m[u][v]` is 1 (or the weight) when the edge exists.

```cpp
std::vector<std::vector<int>> m(n, std::vector<int>(n, 0));
for (const auto& e : edges) m[e[0]][e[1]] = m[e[1]][e[0]] = 1;
```

Edge lookup is $O(1)$, but space is $O(V^2)$ and listing neighbours costs $O(V)$ even when there are few. Use it for
small or dense graphs, or algorithms that are naturally $O(V^2)$ or $O(V^3)$ anyway (Floyd-Warshall).

|                    | Edge list | Adjacency list | Adjacency matrix |
| ------------------ | --------- | -------------- | ---------------- |
| Space              | $O(E)$    | $O(V + E)$     | $O(V^2)$         |
| Neighbours of v    | $O(E)$    | $O(\deg v)$    | $O(V)$           |
| Is (u, v) an edge? | $O(E)$    | $O(\deg u)$    | $O(1)$           |

With $V = 10^5$, a matrix would need $10^{10}$ cells: impossible. Adjacency lists are the default.

## Implicit graphs: grids

Many problems never mention a graph. In a grid, each cell is a vertex and its (up to four) neighbours are the edges;
you generate neighbours on the fly with direction offsets instead of building a list:

```cpp
const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
for (int d = 0; d < 4; d++) {
    int nr = r + dr[d], nc = c + dc[d];
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] != '#') { /* neighbour */ }
}
```

Other implicit graphs: words differing by one letter, states of a puzzle, numbers reachable by allowed operations.

> [!question]- A connected undirected graph has 10 vertices and 9 edges. What must it be?
> A tree: a connected graph with $n - 1$ edges has no cycles.

## Key takeaways

- Directed or undirected, weighted or not; $V$ vertices, $E$ edges; sparse vs dense.
- Edge lists suit edge-by-edge algorithms; adjacency lists suit traversal ($O(V + E)$); matrices suit small dense graphs.
- Build an adjacency list from an edge list, adding both directions for undirected edges.
- Grids and state spaces are implicit graphs: generate neighbours on the fly.
- A tree is connected and acyclic with $n - 1$ edges.
