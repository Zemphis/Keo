---
id: dp-2d-pattern
version: 1
---

# Recognising 2-D DP

When one index isn't enough to describe a subproblem, the DP table gets a second dimension. Almost every 2-D DP in
interviews falls into one of three families, and recognising the family tells you what the two indices mean, which
transitions to try, and which order to fill the table in.

## Family 1: grids

The input is a grid, and moves go in limited directions (right and down, maybe diagonal). `dp[r][c]` is the answer for
reaching cell `(r, c)` (number of paths, minimum cost, maximum value) and comes from the cells you could have arrived from.

- Fill order: row by row, left to right.
- Cues: "move only right or down", "paths from the top-left to the bottom-right", obstacles.

## Family 2: two sequences

Two strings or arrays are compared or combined. `dp[i][j]` is the answer for the first `i` elements of one and the first `j`
of the other. Transitions look at the last elements: match them, or drop one from either side.

- Fill order: increasing `i`, then increasing `j`; row and column 0 are the empty prefixes.
- Cues: longest common subsequence, edit distance, interleaving, matching a pattern against a text, aligning two lists.

## Family 3: intervals

A single sequence is split or merged in ranges, and the best way to handle `[l, r]` depends on how you split it.
`dp[l][r]` is the answer for the range; the transition tries every split point `k` between `l` and `r`:

$$dp[l][r] = \min_{l \le k < r} \big(dp[l][k] + dp[k+1][r]\big) + \text{cost}(l, r).$$

- Fill order: by increasing **length** of the range, so the smaller ranges a split needs are already done.
- Cues: "merge adjacent", "cut a stick", "burst/remove elements and score depends on neighbours", "best way to parenthesise".
- Cost: $O(n^3)$, so expect $n$ around 100 to 500.

## Adding a dimension for a limit

Sometimes a 1-D problem gets an extra constraint: "at most k transactions", "with remaining budget b", "using exactly j items".
Add an index for it: `dp[i][j]` = best for the first `i` elements having used `j` of the limit. The transition either uses one
more unit of the limit or doesn't.

## Saving memory

Grids and two-sequence DPs usually read only the current and previous rows, so two rows (or one, carefully) suffice:
$O(m)$ instead of $O(nm)$. Interval DP needs the full table. If you must reconstruct the solution (which path, which
alignment), keep the full table.

> [!question]- "Minimum cost to cut a rod at given positions, where each cut costs the current piece's length." Which family?
> Intervals: the cost of a range depends on where you cut it first, so dp[l][r] tries every cut inside, filled by length.

## Key takeaways

- Three families: grids (`dp[r][c]`), two sequences (`dp[i][j]` over prefixes), intervals (`dp[l][r]` over ranges).
- Grids and sequences fill row by row; intervals fill by increasing length and try every split point.
- An extra limit (transactions, budget, count) becomes an extra index.
- Rolling rows save memory for grids and sequences; interval DP needs the full table; reconstruction needs it too.
