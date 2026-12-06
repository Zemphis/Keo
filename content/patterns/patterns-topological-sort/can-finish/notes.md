---
id: can-finish
version: 1
---

# Detecting cycles in dependencies

"Can every task be completed?" is the most basic dependency question. It has a crisp answer: yes exactly when the
dependency graph has **no directed cycle**. Kahn's algorithm answers it as a by-product of trying to build an order.

## Why cycles are the only obstacle

If tasks form a cycle (A needs B, B needs C, C needs A), none of them can go first, so none can ever start. Conversely, if
there is no cycle, some task has no unfinished prerequisites at every moment (every DAG has a vertex with in-degree 0), so
you can always make progress until everything is done.

## Kahn's algorithm as a cycle test

```cpp
bool canFinish(int n, const std::vector<std::vector<int>>& prereq) {   // prereq[i] = {a, b}: a before b
    std::vector<std::vector<int>> adj(n);
    std::vector<int> indeg(n, 0);
    for (const auto& p : prereq) { adj[p[0]].push_back(p[1]); indeg[p[1]]++; }
    std::queue<int> q;
    for (int v = 0; v < n; v++) if (indeg[v] == 0) q.push(v);
    int done = 0;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        done++;
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    return done == n;            // tasks on (or after) a cycle never reach in-degree 0
}
```

$O(V + E)$ time and space.

## Edge cases the input may contain

- **Self-dependencies** (`[3, 3]`): a cycle of length one. Kahn's algorithm handles it automatically: task 3's in-degree
  never drops to 0.
- **Duplicate edges**: each copy increments the in-degree once and decrements it once when the prerequisite finishes, so
  they cancel out correctly.
- **Disconnected tasks**: tasks with no edges have in-degree 0 and are finished immediately.
- **Tasks downstream of a cycle** are also unfinishable, even if they aren't on the cycle themselves; the count captures
  that too.

## The DFS alternative

A DFS with three colours (unvisited, in progress, done) detects a cycle when it reaches an **in-progress** vertex, a back
edge. It's equally fast, but recursive DFS can overflow the stack on long chains of $10^5$ tasks; Kahn's algorithm is
iterative.

> [!question]- Tasks 0 → 1, 1 → 2, 2 → 1, and 3 with no edges. How many tasks does Kahn's algorithm finish?
> 2: tasks 0 and 3. Tasks 1 and 2 form a cycle and never become available.

## Key takeaways

- All tasks can be completed exactly when the dependency graph has no directed cycle.
- Kahn's algorithm finishes fewer than n tasks exactly when a cycle exists.
- Self-loops, duplicate edges and isolated tasks need no special handling.
- $O(V + E)$; iterative, so safe for very long dependency chains.
