A warehouse robot drives across a grid: `warehouse[r][c]` is `'.'` for an open cell and `'#'` for a shelf. It starts at the
top-left cell and must reach the bottom-right cell. Each move goes one cell **right**, one cell **down**, or one cell
**diagonally down-right**, and it can never enter a shelf.

Return the number of different routes, modulo $10^9 + 7$. If the start or the end is a shelf, there are no routes.

**Constraints**

- `1 <= warehouse.length, warehouse[0].length <= 300`, all rows the same length
- `warehouse[r][c]` is `'.'` or `'#'`

**Example 1**

Input: warehouse = ["...", "..."]
Output: 5

Three routes use only right and down moves; two more use one diagonal step.

**Example 2**

Input: warehouse = [".#", ".."]
Output: 2

Down then right, or one diagonal step.

**Example 3**

Input: warehouse = ["#"]
Output: 0
