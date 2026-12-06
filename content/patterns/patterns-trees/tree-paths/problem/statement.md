A park's trail map is a binary tree: node `i` is a clearing with a marker number `vals[i]`, and `left[i]` and `right[i]`
are the clearings below it (`-1` for none). Node 0 is the entrance. Walking between connected clearings, a hiker wants a
**zigzag trail**: a simple path (no clearing visited twice) in which every two consecutive clearings have markers of
**different parity** (one even, one odd). A single clearing is a zigzag trail of length 1.

Return the number of clearings on the longest zigzag trail. The trail can go up and down the tree and need not include the
entrance.

**Constraints**

- `1 <= n <= 10^5`, where `vals`, `left` and `right` have length `n`
- `-10^9 <= vals[i] <= 10^9`
- the arrays describe a valid binary tree rooted at node 0

**Example 1**

Input: vals = [2, 3, 5, 4, 8, 7], left = [1, 3, 5, -1, -1, -1], right = [2, 4, -1, -1, -1, -1]
Output: 4

The trail 4 → 3 → 2 → 5 alternates even, odd, even, odd. The clearing 7 can't follow 5 (both odd).

**Example 2**

Input: vals = [4, 6, 8], left = [1, -1, -1], right = [2, -1, -1]
Output: 1

All markers are even, so no two clearings can be consecutive.

**Example 3**

Input: vals = [1, 2, 3, 4, 5], left = [1, 2, 3, 4, -1], right = [-1, -1, -1, -1, -1]
Output: 5
