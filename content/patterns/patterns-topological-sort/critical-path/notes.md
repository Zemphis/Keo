---
id: critical-path
version: 1
---

# Longest paths in a DAG

When independent tasks can run at the same time, a project's length isn't the sum of its tasks; it's the length of the
longest chain of dependent tasks, the **critical path**. Longest simple paths are NP-hard in general graphs, but in a DAG
they're easy: process vertices in topological order and apply a one-line DP.

## Earliest start and finish times

Each task `v` has a duration `d[v]` and can start once **all** its prerequisites have finished:

$$\text{start}(v) = \max_{u \to v} \text{finish}(u) \quad (0 \text{ if none}), \qquad \text{finish}(v) = \text{start}(v) + d[v].$$

The project ends at $\max_v \text{finish}(v)$.

A topological order guarantees every prerequisite is processed before the task that needs it, so each `start(v)` is final
when `v` is processed. Kahn's algorithm provides the order and the DP in the same loop:

```cpp
std::vector<long long> start(n, 0);
long long projectEnd = 0;
int processed = 0;
while (!q.empty()) {
    int u = q.front(); q.pop();
    processed++;
    long long finish = start[u] + d[u];
    projectEnd = std::max(projectEnd, finish);
    for (int v : adj[u]) {
        start[v] = std::max(start[v], finish);        // v can't start before u finishes
        if (--indeg[v] == 0) q.push(v);
    }
}
if (processed < n) projectEnd = -1;                   // a cycle: impossible schedule
```

$O(V + E)$.

## Why it is a longest path

`finish(v)` equals the largest total duration along any chain of tasks ending at `v`: each step takes the slowest
prerequisite. So the project length is the longest path in the DAG, weighted by task durations. Tasks on that path are
**critical**: delaying any of them delays the whole project. Tasks off it have **slack**.

## Other DAG DPs with the same shape

Processing in topological order lets you compute, for every vertex:

- the **number of paths** from the sources (sum over predecessors);
- the **best score** of a path ending there (max over predecessors plus the vertex's value);
- the **shortest path** from one source even with negative edge weights (min over predecessors).

All are $O(V + E)$, because there are no cycles to revisit.

## Details

- Use `long long` for times: $10^5$ tasks of $10^9$ each sum to $10^{14}$.
- With unlimited workers, tasks that are available run in parallel; with a limited number of workers the problem becomes much
  harder (it's a scheduling problem, often NP-hard).
- Report a cycle as the problem asks (often −1): no schedule exists.

> [!question]- Tasks A (3 days), B (2), C (4), D (1); B and C need A; D needs B and C. When does the project end?
> Day 8: A ends at 3, C ends at 7 (the slower branch), D ends at 8.

## Key takeaways

- With parallel execution, project length = longest path through the dependency DAG, weighted by durations.
- start(v) = max finish of prerequisites; finish(v) = start(v) + d(v); process in topological order.
- Longest paths are easy in DAGs (one pass), unlike in general graphs.
- The same topological-order DP counts paths and finds best or shortest paths in $O(V + E)$.
- Use `long long`; a cycle means no schedule.
