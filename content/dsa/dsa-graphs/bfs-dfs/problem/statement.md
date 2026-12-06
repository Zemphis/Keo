A farm map is a grid: `field[r][c]` is a lowercase letter naming the crop planted in that square. A **plot** is a group
of squares with the same crop that are connected through squares sharing a side (up, down, left or right). Diagonal
squares do not connect.

Return the number of plots on the map.

**Constraints**

- `1 <= field.length <= 300`, and every row has the same length between 1 and 300
- every character is a lowercase English letter

**Example 1**

Input: field = ["aab", "abb", "ccb"]
Output: 3

The a squares form one plot, the b squares another, and the two c squares a third.

**Example 2**

Input: field = ["xyx", "yxy"]
Output: 6

No two equal letters share a side, so every square is its own plot.

**Example 3**

Input: field = ["zzzz"]
Output: 1
