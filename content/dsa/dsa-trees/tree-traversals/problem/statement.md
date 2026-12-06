A company's org chart is a binary tree: node `i` is an employee with performance score `vals[i]`, and `left[i]` and
`right[i]` are the indices of the people they manage directly (`-1` means nobody). Node 0 is the CEO. An empty company
has empty vectors.

HR wants to know how uneven each layer of the company is. For every depth (the CEO is depth 0, their reports depth 1,
and so on), compute the **spread**: the highest score at that depth minus the lowest score at that depth.

Return the spreads in order of depth.

**Constraints**

- `0 <= n <= 10^5`, where `vals`, `left` and `right` all have length `n`
- `-10^9 <= vals[i] <= 10^9`
- the arrays describe a valid binary tree rooted at node 0
- a spread is at most $2 \times 10^9$, which still fits in an `int`

**Example 1**

Input: vals = [5, 3, 9, 1, 4, 8], left = [1, 3, 5, -1, -1, -1], right = [2, 4, -1, -1, -1, -1]
Output: [0, 6, 7]

Depth 0 is just 5. Depth 1 has 3 and 9 (spread 6). Depth 2 has 1, 4 and 8 (spread 7).

**Example 2**

Input: vals = [7], left = [-1], right = [-1]
Output: [0]

**Example 3**

Input: vals = [], left = [], right = []
Output: []
