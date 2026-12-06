## Intuition

Every route into a cell ends with one of three moves, so the routes into `(r, c)` are the routes into the cell above, the cell
to the left and the cell diagonally up-left, added together. Shelves have no routes, which automatically blocks everything that
would pass through them.

## The DP

- **State**: `ways[r][c]` = number of routes from the start to `(r, c)`, modulo $10^9 + 7$.
- **Transition**: for an open cell, the sum of `ways` at `(r-1, c)`, `(r, c-1)` and `(r-1, c-1)` (when inside the grid).
- **Base**: `ways[0][0] = 1` if the start is open (0 otherwise). **Order**: row by row, left to right.
- **Answer**: `ways[R-1][C-1]`.

## Why it's correct

The last move of a route into `(r, c)` determines which of the three neighbouring cells it came from, so the three groups of
routes are disjoint and together contain every route. All three neighbours come earlier in row-by-row order. A shelf's count
stays 0, so no route passes through it; a blocked start leaves every count at 0.

## Complexity

- Time: $O(R \cdot C)$.
- Space: $O(R \cdot C)$, or one row if you keep the previous row's diagonal value.

## Common mistakes

Forgetting the modulus (counts grow exponentially). Adding three `int` values near the modulus (overflow), which is why the sum
uses `long long`. Forgetting that the start may be a shelf.

```cpp
int countRoutes(const vector<string>& warehouse) {
    const long long MOD = 1000000007;
    int R = warehouse.size(), C = warehouse[0].size();
    vector<vector<long long>> ways(R, vector<long long>(C, 0));
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (warehouse[r][c] == '#') continue;
            if (r == 0 && c == 0) {
                ways[r][c] = 1;
                continue;
            }
            long long w = 0;
            if (r > 0) w += ways[r - 1][c];
            if (c > 0) w += ways[r][c - 1];
            if (r > 0 && c > 0) w += ways[r - 1][c - 1];
            ways[r][c] = w % MOD;
        }
    return (int)ways[R - 1][C - 1];
}
```
