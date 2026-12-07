---
id: graph-traversal-pattern
version: 1
---

# Recognising graph traversal

Many interview problems are graph problems that never use the word "graph". A maze, a map of islands, a word ladder, a
lock with dials, people and friendships, a game board: each is a set of **states** connected by **moves**. Once you name
the nodes and edges, BFS or DFS does the rest.

## Spotting the graph

Ask two questions:

1. **What are the nodes?** Grid cells, words, configurations of a puzzle, people, (position, extra-info) pairs.
2. **What are the edges?** Moves between neighbouring cells, changing one letter, turning one dial, a friendship.

If the answer is "states and moves", it's a graph search, even if nothing is stored as an adjacency list. Neighbours are
generated on the fly.

## Which search

| Question                                                                        | Search                                                              |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Fewest moves / shortest path, every move costs the same                         | BFS                                                                 |
| Can I reach X at all? Which cells are connected?                                | BFS or DFS                                                          |
| Count regions / islands / components                                            | BFS or DFS from every unvisited node                                |
| Distance to the **nearest** of several sources                                  | **multi-source** BFS (all sources start in the queue at distance 0) |
| Fewest moves when the state includes extra info (keys held, walls broken, fuel) | BFS over **(position, info)** states                                |
| Moves have different costs                                                      | Dijkstra (a later unit)                                             |

## Multi-source BFS

To find every cell's distance to its **nearest** source (fire stations, routers, rotten fruit spreading), don't run one BFS
per source. Put **all** sources in the queue at distance 0 and run a single BFS. Layers then expand from all sources at once,
and each cell is first reached from its nearest source. $O(\text{cells})$ instead of $O(\text{sources} \times \text{cells})$.

## BFS over states

When the position alone doesn't determine what can happen next, the node must include the extra information:
`(row, col, keysHeld)`, `(row, col, wallsBrokenLeft)`, `(city, fuel)`. The visited set is over these full states; the same cell
can be visited again with different extra information. The state space is (positions) × (values of the extra info), which
must be small enough to explore.

## Practical rules

- **Mark visited when pushing**, not when popping, so each node enters the queue once.
- For grids, use `dr`/`dc` arrays and a bounds check; a visited grid (or overwriting the input, if allowed) beats a hash set.
- Prefer BFS or an explicit stack over recursive DFS on large grids: a winding region can be tens of thousands of cells
  deep, and Python stops recursing at about 1,000.

> [!question]- "Each minute, every fresh orange next to a rotten one becomes rotten. How long until all are rotten?" Which search?
> Multi-source BFS: all initially rotten oranges start in the queue; the answer is the largest distance reached (or −1 if
> some orange is never reached).

## Key takeaways

- Name the nodes and edges: grids, words, puzzle states and people are all graphs.
- BFS for fewest equal-cost moves; BFS or DFS for reachability and components.
- Multi-source BFS: all sources in the queue at distance 0 give distances to the nearest source.
- When extra information matters, BFS over (position, info) states with a visited set over full states.
- Mark visited on push; prefer iterative searches on big grids.
