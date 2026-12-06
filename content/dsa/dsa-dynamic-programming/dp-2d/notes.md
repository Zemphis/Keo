---
id: dp-2d
version: 1
---

# 2-D dynamic programming

When a subproblem needs two numbers to describe it, the DP table becomes two-dimensional. The two most common shapes in
interviews are **grids** (where am I?) and **pairs of sequences** (how much of each string have I used?). The four design
questions from 1-D DP stay the same; only the state grows.

## Grid paths

Moving only right or down through an `R × C` grid, how many paths go from the top-left to the bottom-right?

- **State**: `dp[r][c]` = number of paths from `(0, 0)` to `(r, c)`.
- **Transition**: the last move came from above or from the left: `dp[r][c] = dp[r-1][c] + dp[r][c-1]`.
- **Base case**: `dp[0][0] = 1`; cells outside the grid contribute 0.
- **Order**: row by row, left to right, so both sources are ready.

```cpp
std::vector<std::vector<long long>> dp(R, std::vector<long long>(C, 0));
for (int r = 0; r < R; r++)
    for (int c = 0; c < C; c++) {
        if (blocked[r][c]) continue;                 // stays 0: no path ends here
        if (r == 0 && c == 0) { dp[r][c] = 1; continue; }
        if (r > 0) dp[r][c] += dp[r - 1][c];
        if (c > 0) dp[r][c] += dp[r][c - 1];
    }
```

Swap the sum for a `min` or `max` plus the cell's cost and you get the cheapest or most valuable path. When optimising,
blocked or unreachable cells need a marker that means "impossible" (for example `LLONG_MIN` for a maximum), and you must
not add a cell's value to an impossible predecessor.

## Two sequences: longest common subsequence

Given strings `a` and `b`, the **longest common subsequence** (LCS) is the longest string that appears in both, in order
but not necessarily contiguously. "planet" and "plants" have an LCS of length 5 ("plant").

- **State**: `dp[i][j]` = LCS length of the first `i` characters of `a` and the first `j` of `b`.
- **Transition**: if `a[i-1] == b[j-1]`, that character extends the LCS: `dp[i-1][j-1] + 1`. Otherwise one of the two
  last characters isn't used: `max(dp[i-1][j], dp[i][j-1])`.
- **Base case**: `dp[0][j] = dp[i][0] = 0` (an empty prefix shares nothing).

```cpp
int lcs(const std::string& a, const std::string& b) {
    int n = a.size(), m = b.size();
    std::vector<std::vector<int>> dp(n + 1, std::vector<int>(m + 1, 0));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++)
            dp[i][j] = (a[i - 1] == b[j - 1]) ? dp[i - 1][j - 1] + 1
                                               : std::max(dp[i - 1][j], dp[i][j - 1]);
    return dp[n][m];
}
```

Using prefix **lengths** (`i`, `j` from 0) instead of indices gives the empty prefix a row and column of its own, which
removes special cases. That `n + 1 × m + 1` table is the standard layout for string DPs.

## Saving space: one row

Both examples read only the current row and the row above. Keep two rows (or one row plus a saved diagonal value) to
cut space from $O(nm)$ to $O(m)$:

```cpp
std::vector<long long> row(C, 0);          // grid paths, one row
row[0] = 1;
for (int r = 0; r < R; r++)
    for (int c = 0; c < C; c++) {
        if (blocked[r][c]) row[c] = 0;
        else if (c > 0) row[c] += row[c - 1];   // row[c] still holds the value from the row above
    }
```

The catch: if you need to **reconstruct** the actual path or subsequence, you need the full table.

> [!tip] Fill order
> Before writing loops, check that each state's dependencies are computed earlier in your order. For grids and
> prefix pairs, increasing row then increasing column always works.

> [!question]- How many right/down paths cross an open 3 × 3 grid?
> 6: you make 2 right and 2 down moves in some order, $\binom{4}{2} = 6$.

## Key takeaways

- Two-dimensional state for grids (`dp[r][c]`) and for pairs of prefixes (`dp[i][j]`).
- Grid paths: from above plus from the left; switch to min/max for best paths and mark impossible cells.
- LCS: match extends the diagonal; otherwise take the best of dropping a character from either string.
- Index string DPs by prefix length with an extra row and column for the empty prefix.
- One row (or two) suffices when only the previous row is read, unless you must reconstruct the answer.
