---
id: coping-with-hardness
version: 1
---

# Coping with hard problems

Recognising that a problem is NP-hard is only half the job. The other half is doing something useful anyway. There are
four broad strategies: exploit small inputs, exploit special structure, accept an approximate answer with a guarantee, or
use a heuristic with no guarantee. Interviewers like candidates who can name the right one for the constraints.

## 1. Exploit small n: smarter exponential search

Exponential is fine when $n$ is small, but the base of the exponent matters: $n!$ is hopeless at $n = 15$, while $2^n$
handles $n = 25$.

**Backtracking with pruning** stops exploring a partial solution as soon as it can't beat the best found so far
(branch and bound).

**Bitmask DP** replaces "all orderings" with "all subsets". For the travelling salesperson problem, the **Held-Karp**
algorithm uses the state `dp[mask][last]`: the cheapest way to visit exactly the cities in `mask`, ending at `last`.

```python
# dist[i][j]: cost from i to j; start at city 0; n <= 16.
INF = float("inf")
dp = [[INF] * n for _ in range(1 << n)]
dp[1][0] = 0                                          # visited {0}, standing at 0
for mask in range(1, 1 << n):
    for last in range(n):
        cur = dp[mask][last]
        if cur == INF or not mask >> last & 1:
            continue
        for nxt in range(n):
            if mask >> nxt & 1:                       # already visited
                continue
            nm = mask | 1 << nxt
            if cur + dist[last][nxt] < dp[nm][nxt]:
                dp[nm][nxt] = cur + dist[last][nxt]
# tour cost: min(dp[(1 << n) - 1][last] + dist[last][0] for last in range(n))
```

$O(2^n \cdot n^2)$ instead of $O(n!)$: at $n = 16$ about $1.7 \times 10^7$ steps versus $2 \times 10^{13}$. That is
instant in C++ but takes several seconds in pure Python, so in Python keep $n$ around 15 or below, skip unreachable
states early (as above), and hoist lookups out of the inner loop.

**Meet in the middle** splits the input in half, enumerates each half ($2^{n/2}$ each), and combines the halves with
sorting or hashing. Subset sum on 40 numbers becomes two lists of about a million sums.

## 2. Exploit structure

Check whether your instance is a special case that is easy: a tree instead of a general graph, small numeric values
(pseudo-polynomial DP), a bipartite graph, intervals on a line, bounded degree. Many real inputs have such structure.

## 3. Approximation algorithms

An **approximation algorithm** runs in polynomial time and **guarantees** its answer is within a factor of the optimum.

- **Vertex cover, factor 2**: while some edge has neither endpoint chosen, take **both** endpoints. The chosen edges share
  no endpoints, and any cover must take at least one end of each, so the result is at most twice the optimum.
- **Set cover, factor about $\ln n$**: repeatedly take the set that covers the most still-uncovered elements. This greedy
  is essentially the best possible guarantee for set cover.
- **Metric TSP, factor 2**: walk around a minimum spanning tree, skipping repeated cities (triangle inequality makes
  shortcuts no longer).

## 4. Heuristics and local search

With no guarantee, but often very good results in practice:

- **Local search / hill climbing**: start with any solution and repeatedly make a small improving change (swap two cities
  in a tour, move one item between groups) until none helps. It can get stuck in a local optimum.
- **Simulated annealing**: like hill climbing, but sometimes accepts a worse move, with a probability that shrinks over
  time, to escape local optima.
- **Greedy plus restarts**, or randomised greedy repeated many times, keeping the best.

## Choosing, by constraints

| Constraints                            | Approach                              |
| -------------------------------------- | ------------------------------------- |
| $n \le 10$                             | brute force over permutations         |
| $n \le 20$                             | bitmask DP, backtracking with pruning |
| $n \le 40$                             | meet in the middle                    |
| large $n$, small numbers               | pseudo-polynomial DP                  |
| large $n$, structure (tree, intervals) | specialised polynomial algorithm      |
| large $n$, need a guarantee            | approximation algorithm               |
| large $n$, need something good         | heuristics, local search              |

> [!question]- Why is the 2-approximation for vertex cover allowed to take both endpoints of an edge?
> Any cover must include at least one endpoint of each chosen edge, and the chosen edges don't share endpoints, so the
> optimum is at least half of what the algorithm takes.

## Key takeaways

- Small n: backtracking with pruning, bitmask DP ($O(2^n n^2)$ for TSP), meet in the middle ($2^{n/2}$).
- Look for structure that makes your instance easy: trees, small numbers, intervals, bipartite graphs.
- Approximations give guarantees: vertex cover within 2, greedy set cover within about $\ln n$.
- Heuristics (local search, simulated annealing) often work well but promise nothing.
- Let the constraints choose the strategy.
