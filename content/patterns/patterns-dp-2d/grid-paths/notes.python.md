---
id: grid-paths
version: 1
---

# Grid paths

Counting or optimising paths across a grid, when moves only go "forward" (right, down, sometimes diagonally), is the
friendliest 2-D DP: every cell's answer depends only on the few cells you could have stepped from, and those come earlier
in row-by-row order.

## Counting paths

With moves right and down, the paths into `(r, c)` are exactly the paths into `(r - 1, c)` followed by a down move plus the
paths into `(r, c - 1)` followed by a right move:

$$\text{ways}[r][c] = \text{ways}[r-1][c] + \text{ways}[r][c-1], \qquad \text{ways}[0][0] = 1.$$

Allowing a diagonal move adds a third term, `ways[r-1][c-1]`. Each allowed move type is one term.

## Obstacles

A blocked cell has **0** paths through it. Setting it to 0 (and skipping its own computation) is all it takes; cells beyond it
simply receive nothing from it. Check the start cell too: if it's blocked, there are no paths at all.

```python
MOD = 1_000_000_007
ways = [[0] * C for _ in range(R)]
for r in range(R):
    for c in range(C):
        if grid[r][c] == '#':
            continue                                         # stays 0
        if r == 0 and c == 0:
            ways[r][c] = 1
            continue
        w = 0
        if r > 0:
            w += ways[r - 1][c]
        if c > 0:
            w += ways[r][c - 1]
        ways[r][c] = w % MOD
```

## Large counts

Without obstacles, an $R \times C$ grid has $\binom{R + C - 2}{R - 1}$ right/down paths, astronomically many for a
$100 \times 100$ grid. Problems ask for the count modulo $10^9 + 7$: reduce after every addition. Python integers can't overflow,
but unreduced counts grow to hundreds of digits and every addition gets slower.

## Minimum or maximum instead of counting

Replace the sum with a `min` or `max` and add the cell's own cost. Blocked or unreachable cells then need a sentinel
(infinity for minimisation) instead of 0, because 0 would look like a valid free path.

## Memory

Row `r` only reads row `r - 1` and the current row, so one array of length `C` can be updated in place, left to right
(`ways[c] += ways[c - 1]`, with care for the diagonal term, which needs the old value of `ways[c - 1]` saved before it is
overwritten).

> [!question]- With right, down and diagonal moves, how many paths cross an open 2 × 2 grid?
> 3: right then down, down then right, or one diagonal step.

## Key takeaways

- ways[r][c] = sum of the ways into each cell you can step from; one term per allowed move.
- Blocked cells hold 0 (counting) or a sentinel (optimising); check the start cell.
- Reduce counts modulo the prime at every step.
- Build tables with `[[0] * C for _ in range(R)]`; `[[0] * C] * R` repeats one row object R times.
- One rolling row suffices; save the diagonal value before overwriting.
