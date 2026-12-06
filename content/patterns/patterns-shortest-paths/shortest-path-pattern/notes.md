---
id: shortest-path-pattern
version: 1
---

# Choosing a shortest-path algorithm

"Fewest", "cheapest", "fastest", "minimum cost to get from A to B" are shortest-path questions. There are several
algorithms, and picking the right one is mostly a matter of reading the edge weights and any extra constraints. This lesson
is a decision guide with the reasoning behind each choice.

## By edge weights

| Edges                                 | Algorithm                | Cost                |
| ------------------------------------- | ------------------------ | ------------------- |
| all equal (count steps)               | BFS                      | $O(V + E)$          |
| only 0 or 1                           | 0-1 BFS with a deque     | $O(V + E)$          |
| non-negative                          | Dijkstra with a min-heap | $O((V + E) \log V)$ |
| possibly negative, no negative cycles | Bellman-Ford             | $O(V E)$            |
| all pairs, small graph                | Floyd-Warshall           | $O(V^3)$            |
| DAG (any weights)                     | DP in topological order  | $O(V + E)$          |

## 0-1 BFS

When edges cost 0 or 1 (free moves versus paid moves, toggling a switch costs 1), use a **deque**: push a node reached by a
0-edge to the **front** and by a 1-edge to the **back**. The deque then stays sorted by distance, like Dijkstra's heap, but
without the log factor.

## Constraints that change the state

Sometimes the cheapest path isn't allowed: "at most k stops", "fuel for at most F units between refuels", "must alternate
colours". Then the right distance isn't per node but per **(node, extra state)**:

- **At most k edges**: run k rounds of Bellman-Ford relaxation, each from a copy of the previous round's distances, or
  Dijkstra over (node, edges used).
- **Fuel, keys, parity**: Dijkstra or BFS over (node, fuel), (node, keys), (node, parity).

Plain Dijkstra on nodes alone is **wrong** under such constraints: it keeps only the cheapest way into each node, which may
have used up the stops or fuel that a slightly more expensive route still has.

## Questions over many destinations

- "How long until a broadcast reaches everyone?" = the **maximum** shortest distance from the source.
- "Which node is closest to all others?" = run single-source searches from each candidate (or Floyd-Warshall if small).
- "Shortest distance from any of several sources" = add a virtual source, or multi-source BFS/Dijkstra (start with all
  sources at distance 0).

## Practical habits

- Read whether edges are **directed** or two-way; add both directions for two-way roads.
- Use `long long` distances and a large sentinel for "unreachable"; return the problem's value (often −1) for it.
- Watch for **parallel edges** and **self-loops** in the input; the algorithms handle them, but your adjacency building
  shouldn't assume they don't exist.

> [!question]- Moving along a corridor costs 1, taking a slide costs 0. Which algorithm?
> 0-1 BFS: a deque with 0-cost moves pushed to the front and 1-cost moves to the back.

## Key takeaways

- Equal weights: BFS. 0/1 weights: 0-1 BFS. Non-negative: Dijkstra. Negative: Bellman-Ford. All pairs, small: Floyd-Warshall.
- Extra constraints (stops, fuel, keys) need a state that includes them; plain Dijkstra on nodes is wrong.
- "Time to reach everyone" is the maximum of the shortest distances.
- Check direction, use `long long`, and handle unreachable nodes explicitly.
