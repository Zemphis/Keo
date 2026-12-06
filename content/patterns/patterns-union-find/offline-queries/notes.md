---
id: offline-queries
version: 1
---

# Offline connectivity queries

Some questions come in batches: "for each query (u, v, w), can u reach v using only roads whose weight is at most w?" Answering
each query with its own BFS costs $O(Q (V + E))$. If you may answer the queries in **any order** (an **offline** problem),
sort them so that a single union-find, growing as the threshold rises, answers all of them.

## The idea

As the threshold `w` increases, the set of usable edges only **grows**. Union-find handles growing edge sets well. So:

1. Sort the edges by weight.
2. Sort the queries by threshold, remembering each query's **original position**.
3. Sweep through the queries in increasing threshold. Before answering a query, add (unite) every edge with weight `<=` its
   threshold that hasn't been added yet.
4. Answer `find(u) == find(v)` and store the answer at the query's original position.

```cpp
std::vector<int> order(q);
std::iota(order.begin(), order.end(), 0);
std::sort(order.begin(), order.end(), [&](int a, int b) { return queries[a][2] < queries[b][2]; });
std::sort(edges.begin(), edges.end(), [](auto& a, auto& b) { return a[2] < b[2]; });
std::vector<bool> answer(q);
size_t e = 0;
for (int qi : order) {
    while (e < edges.size() && edges[e][2] <= queries[qi][2]) { unite(edges[e][0], edges[e][1]); e++; }
    answer[qi] = find(queries[qi][0]) == find(queries[qi][1]);
}
```

Each edge is added once in total; the edge pointer only moves forward.

## Why the order doesn't change the answers

A query's answer depends only on which edges are allowed (weight ≤ its threshold), not on other queries. When the sweep
reaches a query, exactly those edges have been united, so the answer is correct regardless of the original order.

## Cost

$O(E \log E + Q \log Q)$ for sorting plus nearly $O(E + Q)$ union-find work, versus $O(Q(V + E))$ for one search per query.

## Online versus offline

**Offline** means all queries are known in advance and answers can be computed in any order. If each query must be
answered before the next one is revealed (**online**), this trick doesn't apply, and heavier structures are needed. Many
interview and contest problems are offline even when they don't say so: look for "here is the list of queries".

## The same idea elsewhere

Sorting queries together with events turns many problems into a sweep: "number of points below each threshold", "for each
query time, how many intervals are active", "maximum value reachable with budget b".

> [!question]- Why must the original index of each query be stored?
> Queries are answered in sorted order, but the output must list answers in the input order.

## Key takeaways

- Offline threshold queries: sort edges and queries by weight, sweep upward with union-find.
- Add every edge up to the current threshold before answering; the edge pointer never moves back.
- Store answers at each query's original index.
- $O((E + Q) \log(E + Q))$ instead of a search per query; only works when queries are known in advance.
