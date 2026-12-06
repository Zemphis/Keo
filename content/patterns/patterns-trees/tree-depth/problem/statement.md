A company's departments form a binary tree. Node `i` is a department with profit `vals[i]` (losses are negative), and
`left[i]` and `right[i]` are its sub-departments (`-1` for none). Node 0 is the head office. The **branch** of a department
is the department together with all departments below it, and the branch's profit is the sum over all of them.

Return the largest branch profit over all departments.

**Constraints**

- `1 <= n <= 10^5`, where `vals`, `left` and `right` have length `n`
- `-10^9 <= vals[i] <= 10^9`
- the arrays describe a valid binary tree rooted at node 0

**Example 1**

Input: vals = [1, -5, 4, 2, 3], left = [1, 3, -1, -1, -1], right = [2, 4, -1, -1, -1]
Output: 5

Branch totals: node 3 → 2, node 4 → 3, node 1 → −5 + 2 + 3 = 0, node 2 → 4, node 0 → 1 + 0 + 4 = 5.

**Example 2**

Input: vals = [-7], left = [-1], right = [-1]
Output: -7

**Example 3**

Input: vals = [-2, -1, -3], left = [1, -1, -1], right = [2, -1, -1]
Output: -1

The best branch is the single department with profit −1.
