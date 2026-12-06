A family tree is stored as a binary tree: node `i` is a person (`vals[i]` is an ID you can ignore), and `left[i]` and
`right[i]` are their children (`-1` for none). Node 0 is the oldest ancestor; an empty tree has empty vectors.

Two people are **cousins** if they are in the same generation (the same depth in the tree) but have **different** parents.
Return the number of unordered pairs of cousins.

**Constraints**

- `0 <= n <= 10^5`, where `vals`, `left` and `right` have length `n`
- the arrays describe a valid binary tree rooted at node 0

**Example 1**

Input: vals = [1, 2, 3, 4, 5, 6], left = [1, 3, 5, -1, -1, -1], right = [2, 4, -1, -1, -1, -1]
Output: 2

The youngest generation is 4 and 5 (children of 2) and 6 (child of 3). The cousin pairs are (4, 6) and (5, 6); 4 and 5 are
siblings.

**Example 2**

Input: vals = [1, 2, 3], left = [1, -1, -1], right = [2, -1, -1]
Output: 0

2 and 3 are siblings, not cousins.

**Example 3**

Input: vals = [], left = [], right = []
Output: 0
