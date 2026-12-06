An office floor plan is a grid: `office[r][c]` is `'R'` for a Wi-Fi router, `'#'` for a wall, and `'.'` for an open tile.
Signal travels between tiles that share a side, never through walls; a tile's **signal distance** is the number of steps to
its nearest router (0 for a router's own tile).

Return the largest signal distance over all non-wall tiles. If some non-wall tile can't be reached by any router, return
`-1`.

**Constraints**

- `1 <= office.length, office[0].length <= 300`, all rows the same length
- `office[r][c]` is `'R'`, `'#'` or `'.'`

**Example 1**

Input: office = ["R...", ".##.", "...R"]
Output: 2

Every open tile is at most two steps from one of the routers; for example (0, 2) is two steps from either.

**Example 2**

Input: office = ["R#.", ".#."]
Output: -1

The wall column cuts the right-hand tiles off from the router.

**Example 3**

Input: office = ["R", "R"]
Output: 0
