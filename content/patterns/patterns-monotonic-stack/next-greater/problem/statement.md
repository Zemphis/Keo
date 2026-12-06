A street of buildings is described by `heights`, from west to east. A surveyor standing on the roof of each building
looks east and records the height of the **first building that is strictly shorter** than the one they're standing on.

Return, for each building, that height, or `-1` if no shorter building appears to the east.

**Constraints**

- `1 <= heights.length <= 10^5`
- `0 <= heights[i] <= 10^9`

**Example 1**

Input: heights = [4, 6, 2, 5, 3, 7]
Output: [2, 2, -1, 3, -1, -1]

From 4 the first shorter building is 2; from 6 it is also 2; nothing east of 2 is shorter; from 5 it is 3.

**Example 2**

Input: heights = [1, 2, 3]
Output: [-1, -1, -1]

**Example 3**

Input: heights = [5, 5, 4]
Output: [4, 4, -1]

An equally tall building doesn't count; it must be strictly shorter.
