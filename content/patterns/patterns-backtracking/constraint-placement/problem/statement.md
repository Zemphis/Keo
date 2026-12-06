An art gallery is an `n × n` grid of tiles: `floor[r][c]` is `'.'` for an open tile and `'#'` for a tile occupied by a
sculpture. The gallery needs exactly `k` guards, each standing on an open tile. Guards watch along their row, their column
and both diagonals, and the line of sight passes over sculptures. To avoid wasted effort, **no two guards may share a row, a
column or a diagonal**.

Return the number of different ways to place the `k` guards (two ways differ if some tile holds a guard in one and not the
other).

**Constraints**

- `1 <= n <= 9`, `floor` is `n × n`
- `floor[r][c]` is `'.'` or `'#'`
- `0 <= k <= 9`

**Example 1**

Input: floor = ["....", "....", "....", "...."], k = 4
Output: 2

**Example 2**

Input: floor = ["..", ".."], k = 2
Output: 0

Any two tiles of a 2 × 2 gallery share a row, a column or a diagonal.

**Example 3**

Input: floor = [".#.", "...", ".#."], k = 2
Output: 4
