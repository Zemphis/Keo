---
id: topological-sort
version: 1
---

# Topological sort

When tasks depend on each other (course prerequisites, build steps, spreadsheet cells), you need an order in which every
task comes after everything it depends on. That order is a **topological sort** of a directed graph where an edge
`a → b` means "a must come before b". It exists exactly when the graph has no directed cycle.

## DAGs

A **directed acyclic graph** (DAG) is a directed graph with no directed cycle. Only DAGs have topological orders: in a
cycle `a → b → c → a`, each task would have to come before itself. A DAG can have many valid orders.

Key fact: **every DAG has a vertex with in-degree 0** (no incoming edges). Informally: start anywhere and walk backwards
along incoming edges; without cycles you can't revisit a vertex, so the walk must stop, and it can only stop at a vertex
with nothing coming in. That vertex can safely go first.

## Kahn's algorithm

Repeatedly take a vertex with in-degree 0, output it, and remove its outgoing edges (which may create new in-degree-0
vertices).

```cpp
std::vector<int> topoOrder(int n, const std::vector<std::vector<int>>& edges) {
    std::vector<std::vector<int>> adj(n);
    std::vector<int> indeg(n, 0);
    for (const auto& e : edges) { adj[e[0]].push_back(e[1]); indeg[e[1]]++; }

    std::queue<int> q;
    for (int v = 0; v < n; v++) if (indeg[v] == 0) q.push(v);
    std::vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u])
            if (--indeg[v] == 0) q.push(v);   // all of v's prerequisites are placed
    }
    if ((int)order.size() < n) return {};     // some vertices never reached in-degree 0: a cycle
    return order;
}
```

**Cycle detection comes free**: vertices on a cycle (or depending on one) never reach in-degree 0, so if the order has
fewer than $n$ vertices, the graph has a cycle. Cost: $O(V + E)$.

## Processing in rounds

If you process the queue level by level (all current in-degree-0 vertices form one round), each round is a set of tasks
that can run **in parallel**: their prerequisites are all done. The number of rounds is the length of the longest
dependency chain, which answers questions like "how many semesters are needed to finish every course?"

## DFS-based topological sort

Run DFS; when a vertex **finishes** (all its descendants explored), push it onto a list. Reversing that list gives a
topological order, because every vertex finishes after everything reachable from it.

Cycle detection with DFS needs three states per vertex: unvisited, **in progress** (on the current DFS path), and done.
Reaching an in-progress vertex means you found a back edge: a cycle.

```cpp
// state: 0 = unvisited, 1 = in progress, 2 = done
bool dfs(int u, const std::vector<std::vector<int>>& adj, std::vector<int>& state, std::vector<int>& post) {
    state[u] = 1;
    for (int v : adj[u]) {
        if (state[v] == 1) return false;                  // back edge: cycle
        if (state[v] == 0 && !dfs(v, adj, state, post)) return false;
    }
    state[u] = 2;
    post.push_back(u);
    return true;
}
```

Kahn's version is iterative (no deep recursion) and gives rounds naturally, so it is usually the safer interview choice.

> [!warning] Edge direction
> Decide what an edge means before coding. If the input says "[a, b]: b requires a", the edge is `a → b`. Reversing it
> silently produces a reversed order.

> [!question]- Tasks: 0 → 1, 0 → 2, 1 → 3, 2 → 3. How many parallel rounds are needed?
> Three: {0}, then {1, 2}, then {3}.

## Key takeaways

- A topological order puts every vertex after all its prerequisites; it exists exactly for DAGs.
- Kahn: repeatedly remove in-degree-0 vertices; fewer than $n$ output vertices means a cycle. $O(V + E)$.
- Processing Kahn's queue in rounds gives parallel stages; the number of rounds is the longest chain.
- DFS alternative: reverse post-order; detect cycles with an "in progress" state.
- Get the edge direction right from the problem's wording.
