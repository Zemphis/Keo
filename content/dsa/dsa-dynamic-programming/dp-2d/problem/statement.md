An orchard is a grid of squares. `orchard[r][c]` is the number of apples that can be picked in square `(r, c)`, or `-1`
if the square is a rock that can't be entered. A picker starts at the top-left square and must reach the bottom-right
square, moving only **right** or **down** one square at a time, picking every apple on the squares they visit (including
the first and last).

Return the largest number of apples the picker can collect, or `-1` if there is no valid route (for example because the
start or the end is a rock).

**Constraints**

- `1 <= orchard.length, orchard[0].length <= 300`, all rows the same length
- `-1 <= orchard[r][c] <= 1000`

**Example 1**

Input: orchard = [[2, 0, 4], [1, 6, 1], [3, 1, 2]]
Output: 12

Down, right, right, down: 2 + 1 + 6 + 1 + 2.

**Example 2**

Input: orchard = [[0, -1], [-1, 0]]
Output: -1

Both squares next to the start are rocks.

**Example 3**

Input: orchard = [[7]]
Output: 7
