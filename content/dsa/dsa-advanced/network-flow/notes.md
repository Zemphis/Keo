---
id: network-flow
version: 1
---

# Network flow

Think of a network of pipes, each with a capacity, from a source to a sink. How much can flow through per second? This
**maximum flow** problem matters less for its own sake in interviews than for what it models: matching people to jobs,
finding disjoint routes, and splitting things fairly all turn out to be flow problems. The goal of this lesson is to
recognise them and know the key ideas, not to memorise an implementation.

## The setup

A **flow network** is a directed graph with a **source** `s`, a **sink** `t`, and a **capacity** $c(u, v) \ge 0$ on each
edge. A **flow** assigns an amount $f(u, v)$ to each edge such that:

- **capacity**: $0 \le f(u, v) \le c(u, v)$;
- **conservation**: at every vertex except `s` and `t`, flow in equals flow out.

The value of the flow is the net amount leaving `s`. The **maximum flow** problem asks for the largest value.

## Augmenting paths and the residual graph

Greedily pushing flow along any path from `s` to `t` can get stuck at a non-optimal answer, because an early choice may
block a better arrangement. The fix is to allow **undoing** flow.

The **residual graph** has, for every edge `u → v` carrying flow `f` out of capacity `c`:

- a forward edge with remaining capacity `c - f` (more can be pushed);
- a backward edge `v → u` with capacity `f` (that much can be cancelled).

An **augmenting path** is any `s → t` path in the residual graph. Push as much as its smallest residual capacity allows,
update the residual graph, and repeat until no augmenting path exists. This is the **Ford-Fulkerson** method.

Choosing augmenting paths with **BFS** (fewest edges first) gives the **Edmonds-Karp** algorithm, which runs in
$O(V E^2)$ regardless of the capacities.

## Max-flow min-cut

An **s-t cut** splits the vertices into a side containing `s` and a side containing `t`; its capacity is the total
capacity of edges going from the `s` side to the `t` side. Every unit of flow must cross every cut, so any flow is at most
any cut's capacity.

The **max-flow min-cut theorem**: the maximum flow value **equals** the minimum cut capacity. When the algorithm stops,
the vertices reachable from `s` in the residual graph form exactly such a minimum cut. This gives you two answers at once:
how much can flow, and which few edges are the bottleneck.

## Modelling problems as flow

**Bipartite matching.** Assign workers to jobs, each worker to at most one job they can do and each job to at most one
worker. Build: source → each worker (capacity 1), worker → each job they can do (capacity 1), each job → sink
(capacity 1). The maximum flow is the maximum number of assignments, and saturated worker → job edges are the pairs.

**Edge-disjoint paths.** How many routes from `s` to `t` share no link? Give every edge capacity 1; the max flow is the
number of disjoint paths (and by min-cut, also the fewest links whose removal disconnects `s` from `t`).

**Capacities on vertices** ("each router handles at most 5 units") are modelled by splitting a vertex into an "in" and an
"out" vertex joined by an edge with that capacity.

## In interviews

Implementing max flow from scratch is rare. What is common:

- recognising that a problem is matching or flow ("assign each … to at most one …", "how many independent routes");
- knowing the max-flow min-cut connection;
- knowing that bipartite matching has efficient dedicated algorithms (augmenting paths, Hopcroft-Karp).

> [!question]- Edges s→a (3), s→b (2), a→b (1), a→t (2), b→t (3). What is the maximum flow? 5. The cut around `s` has capacity 3 + 2 = 5, and 5 units fit: s→a→t (2), s→a→b→t (1), s→b→t (2).

## Key takeaways

- A flow respects capacities and conservation; max flow maximises what leaves the source.
- Ford-Fulkerson repeatedly pushes flow along augmenting paths in the residual graph, whose backward edges allow undoing.
- Edmonds-Karp uses BFS paths: $O(VE^2)$.
- Max flow equals min cut; the cut identifies the bottleneck edges.
- Bipartite matching, edge-disjoint paths and vertex capacities all reduce to max flow.
