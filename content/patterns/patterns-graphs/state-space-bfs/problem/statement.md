A mining robot moves through a mine mapped as a grid: `mine[r][c]` is `'.'` for an open tunnel tile and `'#'` for solid
rock. Each move goes one tile up, down, left or right, staying inside the grid. The robot carries `charges` drill charges:
moving **into** a rock tile uses up one charge (the tile is drilled through, and the robot stands on it afterwards).

The robot starts at the top-left tile and must reach the bottom-right tile; both are open. Return the minimum number of
moves needed, or `-1` if it is impossible with the charges available.

**Constraints**

- `1 <= mine.length, mine[0].length <= 40`, all rows the same length
- `mine[r][c]` is `'.'` or `'#'`, and `mine[0][0]` and the bottom-right tile are `'.'`
- `0 <= charges <= 40`

**Example 1**

Input: mine = ["..#", "###", "#.."], charges = 1
Output: 4

Right, then down through the rock in the middle, then down and right: one charge used.

**Example 2**

Input: mine = [".#", "#."], charges = 0
Output: -1

Both neighbours of the start are rock and there are no charges.

**Example 3**

Input: mine = ["...."], charges = 0
Output: 3
