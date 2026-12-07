---
id: directed-connectivity
version: 1
---

# Strongly connected components

In an undirected graph, "connected" is simple: if u reaches v, then v reaches u. With one-way edges that symmetry
disappears. A web page can link to another that never links back; a service can call another that never calls it. This
lesson covers what connectivity means for directed graphs and how to find the groups of vertices that all reach each
other.

## Reachability is not symmetric

In a directed graph, `u` **reaches** `v` if there is a directed path from `u` to `v`. BFS or DFS from `u` finds
everything `u` reaches in $O(V + E)$. But `v` may not reach `u`.

Two vertices are **strongly connected** when each reaches the other. This relation splits the vertices into
**strongly connected components** (SCCs): maximal groups where every vertex reaches every other. A vertex on no cycle
is an SCC by itself.

```
0 → 1 → 2 → 0      (a cycle: one SCC {0, 1, 2})
2 → 3 → 4 → 3      (3 and 4 form an SCC {3, 4})
```

Here 0 reaches 3, but 3 can't get back to 0, so they are in different SCCs.

## Testing whether the whole graph is strongly connected

A neat two-search test:

1. Run BFS/DFS from any vertex `s` in the graph. If it misses a vertex, `s` can't reach it: not strongly connected.
2. Build the **reversed** graph (every edge flipped) and search from `s` again. Reaching a vertex `v` in the reversed
   graph means `v` reaches `s` in the original. If this search misses a vertex, not strongly connected.
3. If both searches reach everything, every vertex can get to `s` and `s` can get to every vertex, so any `u` reaches
   any `v` through `s`.

Cost: two searches, $O(V + E)$.

## Kosaraju's algorithm, in two passes

To find **all** the SCCs:

1. Run DFS over the whole graph (restarting from unvisited vertices) and record vertices in order of **finishing time**.
2. On the **reversed** graph, process vertices in **decreasing** finishing time; each DFS started from an unvisited vertex
   collects exactly one SCC.

The intuition: the vertex that finishes last belongs to a "source" component (nothing outside it leads into it in the
condensation). In the reversed graph, a search from it can't leak into other components, so it collects exactly its own
SCC. Removing that SCC and repeating peels the components off one by one. Total: $O(V + E)$.

Tarjan's algorithm finds SCCs in a single DFS using low-link values; it is equally fast but trickier to write from
memory. Either is fine to name in an interview.

## The condensation is a DAG

Shrink each SCC into a single vertex and keep edges between different SCCs. The result, the **condensation**, is always
a DAG: if two components could reach each other, they would be one component. This is how a messy directed graph
becomes something you can topologically sort, for example to process groups of mutually dependent modules in order.

## Where it shows up

- "Can every service reach every other service?" (strong connectivity test).
- Groups of mutually dependent packages or modules, which must be built or deployed together.
- Social or web graphs: finding tightly linked communities.
- 2-SAT (a logic puzzle form) is solved through SCCs of an implication graph.

> [!question]- Edges 0 → 1, 1 → 2, 2 → 1. What are the SCCs?
> {0} and {1, 2}: 1 and 2 reach each other, but nothing leads back to 0.

## Key takeaways

- In directed graphs reachability is one-way; strongly connected means each vertex reaches the other.
- SCCs partition the vertices; a vertex on no cycle is its own SCC.
- Whole graph strongly connected iff a search from `s` reaches all vertices in both the graph and its reverse.
- Kosaraju: DFS finishing order, then DFS on the reversed graph in decreasing finish order; $O(V + E)$.
- Collapsing SCCs gives a DAG, the condensation, which can be topologically sorted.
