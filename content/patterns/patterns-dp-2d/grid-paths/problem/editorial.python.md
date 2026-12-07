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

Forgetting the modulus (counts grow exponentially). Forgetting that the start may be a shelf.

```python
def count_routes(warehouse: list[str]) -> int:
    MOD = 1_000_000_007
    rows, cols = len(warehouse), len(warehouse[0])
    ways = [[0] * cols for _ in range(rows)]  # routes from the start to each cell
    for r in range(rows):
        for c in range(cols):
            if warehouse[r][c] == "#":  # shelves have no routes
                continue
            if r == 0 and c == 0:
                ways[r][c] = 1
                continue
            w = 0
            if r > 0:
                w += ways[r - 1][c]  # from above
            if c > 0:
                w += ways[r][c - 1]  # from the left
            if r > 0 and c > 0:
                w += ways[r - 1][c - 1]  # diagonal
            ways[r][c] = w % MOD
    return ways[rows - 1][cols - 1]
```
