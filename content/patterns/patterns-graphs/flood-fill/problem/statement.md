A warehouse floor is a grid: `floor[r][c]` is `'.'` for an open tile and `'#'` for a tile occupied by a shelf. A liquid is
spilled on tile `(row, col)` and spreads to every open tile it can reach by moving up, down, left or right between open
tiles (never diagonally, never through shelves).

Return the number of tiles the spill covers, including the starting tile. If the starting tile is a shelf, nothing spills:
return 0.

**Constraints**

- `1 <= floor.length, floor[0].length <= 300`, all rows the same length
- `floor[r][c]` is `'.'` or `'#'`
- `0 <= row < floor.length`, `0 <= col < floor[0].length`

**Example 1**

Input: floor = ["..#.", ".##.", "...#"], row = 0, col = 0
Output: 6

The spill covers the two tiles of the top-left corner, the open tile below it, and the three open tiles of the bottom row.

**Example 2**

Input: floor = ["..#.", ".##.", "...#"], row = 0, col = 3
Output: 2

Only (0, 3) and (1, 3) are connected; shelves block the rest.

**Example 3**

Input: floor = ["#.", ".."], row = 0, col = 0
Output: 0
