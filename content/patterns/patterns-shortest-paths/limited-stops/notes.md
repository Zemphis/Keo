---
id: limited-stops
version: 1
---

# Paths with limits

"Cheapest flight with at most k layovers", "fastest route using at most k toll roads", "shortest path with at most k edges":
a limit on the **number of edges** makes ordinary shortest-path algorithms give wrong answers, because the cheapest route
may be too long. Two techniques fix it: Bellman-Ford rounds, and Dijkstra over (node, edges used).

## Why plain Dijkstra fails

Dijkstra keeps one best distance per node and never revisits a node once finalised. Suppose the cheapest way into city X
uses 3 flights, and a slightly pricier way uses 1. With a limit of 2 flights, continuing from X after the 3-flight route is
illegal, but Dijkstra already discarded the 1-flight route. Remembering only the cheapest arrival loses information the
limit makes important.

## Bellman-Ford rounds

After round `r` of relaxing every edge, `dist[v]` is the cheapest cost using **at most r edges**, provided each round reads
only the previous round's values:

```cpp
const long long INF = LLONG_MAX / 4;
std::vector<long long> dist(n, INF);
dist[src] = 0;
for (int round = 0; round < maxEdges; round++) {
    std::vector<long long> next = dist;            // copy: this round may only extend last round's paths
    for (const auto& e : edges)                    // e = {u, v, w}
        if (dist[e[0]] < INF && dist[e[0]] + e[2] < next[e[1]])
            next[e[1]] = dist[e[0]] + e[2];
    dist.swap(next);
}
// dist[t] is the cheapest cost with at most maxEdges edges
```

Without the copy, one round could chain several edges together (relaxing u → v and then v → w in the same pass), exceeding
the limit. Cost: $O(k \cdot E)$ for k rounds.

"At most k **stops**" (intermediate cities) means at most `k + 1` **edges**. Translate carefully.

## Dijkstra over states

Alternatively treat `(node, edges used)` as the state. A state is reachable with a certain cost; edges go from
`(u, j)` to `(v, j + 1)` for `j < k`. Run Dijkstra on this layered graph: $O(k (V + E) \log(kV))$ in the worst case, though it
often explores far fewer states. The answer is the best cost over `(target, j)` for any `j`.

Bellman-Ford rounds are simpler to write and usually what interviewers expect for small k.

## Edge cases

- `src == dst`: cost 0 with zero edges.
- Unreachable within the limit: report the problem's value (often −1), even if the target is reachable with more edges.
- Negative weights: Bellman-Ford rounds still work for a fixed number of edges.

> [!question]- Flights 0 → 1 (100), 1 → 2 (100), 2 → 3 (100), 0 → 3 (500), 0 → 2 (300). Cheapest 0 to 3 with at most one stop?
> 400: 0 → 2 → 3. The 300-cost route 0 → 1 → 2 → 3 needs two stops.

## Key takeaways

- Edge limits break plain Dijkstra, which keeps only the cheapest arrival per node.
- Bellman-Ford rounds: round r gives the cheapest cost with at most r edges, if each round relaxes from a copy.
- At most k stops = at most k + 1 edges.
- Dijkstra over (node, edges used) is the alternative; the answer is the best over all edge counts.
- $O(k \cdot E)$ for the rounds approach.
