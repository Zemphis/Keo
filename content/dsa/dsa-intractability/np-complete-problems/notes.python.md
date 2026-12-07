---
id: np-complete-problems
version: 1
---

# Recognising NP-complete problems

Knowing the definition of NP-completeness is less useful than recognising the famous NP-complete problems when they
turn up in disguise. Most "hard" interview questions are a classic problem wearing a story: scheduling exams becomes graph
colouring, choosing teams becomes independent set, routing a delivery van becomes travelling salesperson. This lesson is a
field guide.

## The classics

| Problem                 | Question (decision form)                                         | Disguises                                   |
| ----------------------- | ---------------------------------------------------------------- | ------------------------------------------- |
| SAT / 3-SAT             | Can these boolean clauses all be satisfied?                      | configuration and rule-checking puzzles     |
| Independent set         | Are there k vertices with no edges between them?                 | picking non-conflicting people or tasks     |
| Clique                  | Are there k vertices all connected to each other?                | finding a tight-knit group                  |
| Vertex cover            | Can k vertices touch every edge?                                 | placing guards or monitors on every link    |
| Set cover               | Can k of these sets together cover every element?                | fewest stations/servers to serve every area |
| Hamiltonian path/cycle  | Is there a path visiting every vertex exactly once?              | visiting every location once                |
| Travelling salesperson  | Is there a tour of all cities with total length at most L?       | delivery and pickup routes                  |
| Graph colouring (k ≥ 3) | Can vertices be coloured with k colours, no edge monochrome?     | scheduling exams, register allocation       |
| Subset sum / partition  | Does a subset add to T? Can the set split into two equal halves? | splitting loads or bills evenly             |
| Knapsack                | Can items of total cost ≤ W reach value ≥ V?                     | budgets, cargo                              |

These problems reduce to each other; for instance a set of vertices is independent exactly when the remaining vertices
form a vertex cover.

## Warning signs

A problem is likely NP-hard when it asks to choose:

- the **best subset** of many items under interacting constraints;
- the **best ordering** of all items (visit everything, schedule everything);
- the **fewest** sets, colours, or vertices that **cover** or **separate** everything.

And especially when the constraints are small ($n \le 20$ or so): the problem setter is telling you exponential time is
expected.

## Small changes, big differences

Many hard problems have an easy twin. Knowing the pairs prevents both false alarms and wasted effort:

| Easy (polynomial)                         | Hard (NP-complete)                       |
| ----------------------------------------- | ---------------------------------------- |
| Shortest path                             | Longest simple path                      |
| 2-colouring (bipartite test)              | 3-colouring                              |
| 2-SAT (clauses of two literals)           | 3-SAT                                    |
| Minimum spanning tree                     | Travelling salesperson; Steiner tree     |
| Eulerian path (every **edge** once)       | Hamiltonian path (every **vertex** once) |
| Matching in a graph                       | 3-dimensional matching                   |
| Knapsack with small capacity (DP $O(nW)$) | Knapsack with huge numbers               |

The knapsack row shows **pseudo-polynomial** algorithms: polynomial in the numeric values, so fast when numbers are small,
even though the general problem is NP-complete.

## Special structure rescues you

Hard problems are often easy on restricted inputs:

- **Trees**: independent set, vertex cover and colouring are solvable by DP on trees in linear time.
- **Bipartite graphs**: vertex cover equals maximum matching size (König's theorem).
- **Intervals**: independent set of intervals is the greedy activity selection.
- **Small numbers**: subset sum and knapsack DPs.

So the question to ask is not only "is this NP-hard?" but "is **my** version of it hard?"

> [!question]- Exams must be scheduled so students never have two at once; minimise the number of time slots. Which classic problem is this?
> Graph colouring: exams are vertices, an edge joins exams sharing a student, and time slots are colours.

## Key takeaways

- Learn the classics: SAT, independent set, clique, vertex cover, set cover, Hamiltonian path, TSP, colouring, subset
  sum, knapsack.
- Warning signs: best subset, best ordering of everything, fewest sets to cover all, and small $n$ in the constraints.
- Easy twins exist: shortest vs longest path, 2- vs 3-colouring, Euler vs Hamilton, 2-SAT vs 3-SAT.
- Pseudo-polynomial DPs handle knapsack and subset sum when numbers are small.
- Restricted structure (trees, bipartite graphs, intervals) often makes a hard problem easy.
