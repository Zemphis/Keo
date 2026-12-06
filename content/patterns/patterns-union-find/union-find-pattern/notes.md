---
id: union-find-pattern
version: 1
---

# Recognising union-find problems

Union-find (disjoint-set union) maintains groups that **only ever merge**, and answers "are these two in the same group?"
in nearly constant time. When a problem is about connectivity that grows over time, or about merging things that share
something, it is usually the simplest and fastest tool.

## The cues

- Edges or relationships **arrive one at a time**, and questions are asked in between: "how many groups now?", "are A and B
  connected yet?", "after which connection is everything joined?".
- **Grouping by shared attributes**: accounts that share an email, people who share a phone number, pixels of the same
  colour that touch.
- **Cycle detection in an undirected graph**: an edge whose endpoints are already connected closes a cycle (the "redundant
  connection").
- **Kruskal's MST**, and questions that process edges in order of weight.
- **Offline queries with thresholds**: "can u reach v using only edges of weight at most w?" for many (u, v, w).

## The template

```cpp
std::vector<int> parent(n), sz(n, 1);
std::iota(parent.begin(), parent.end(), 0);
auto find = [&](int x) {
    while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }   // path halving
    return x;
};
auto unite = [&](int a, int b) {
    a = find(a); b = find(b);
    if (a == b) return false;                // already connected
    if (sz[a] < sz[b]) std::swap(a, b);
    parent[b] = a; sz[a] += sz[b];           // union by size
    return true;
};
```

Keep a `groups` counter starting at `n` and decrement it whenever `unite` returns `true`.

## Mapping attributes to elements

When the "things" are strings or large IDs (emails, usernames), map each distinct one to a small integer first with a hash
map, then run union-find on the integers. For "accounts sharing an email", unite each account with the first account seen
for every email it lists.

## Offline threshold queries

"Using only edges with weight ≤ w, are u and v connected?" for many queries with different w:

1. Sort edges by weight and queries by threshold, remembering each query's original index.
2. Sweep thresholds upward: before answering a query, unite every edge with weight ≤ its threshold.
3. Answer with `find(u) == find(v)` and store the answer at the query's original index.

Each edge is added once overall: $O((E + Q) \log(E + Q))$ for sorting plus nearly linear union-find work.

## When BFS/DFS is simpler

If the graph is fixed and you ask one question (or compute all components once), a single BFS/DFS is just as good and
needs no extra structure. Union-find shines when edges **arrive over time** or queries are **interleaved** with edges. It
can't handle **deleting** edges (process deletions in reverse as additions, if the problem allows going offline).

> [!question]- "After each new road, report whether the capital is connected to the port." Union-find or BFS?
> Union-find: unite the road's endpoints and compare the roots of the capital and the port, nearly O(1) per road, versus a
> full BFS after every road.

## Key takeaways

- Cues: incremental connectivity, grouping by shared attributes, undirected cycle detection, Kruskal, offline thresholds.
- Template: path compression plus union by size; `unite` returns whether two groups merged.
- Map strings or large IDs to small integers before uniting.
- Offline threshold queries: sort edges and queries, sweep, answer into the original positions.
- Prefer BFS/DFS for a single question on a fixed graph; union-find can't delete edges.
