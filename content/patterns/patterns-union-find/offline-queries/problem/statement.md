After a storm, roads between `n` towns are partly flooded. `roads[i] = [a, b, depth]` is a two-way road between towns `a`
and `b` covered by water of the given depth. A truck with clearance `limit` can drive on any road whose depth is **at
most** `limit`.

Each query `queries[j] = [from, to, limit]` asks whether a truck with that clearance can drive from town `from` to town
`to` (possibly through other towns). A truck is always "at" its starting town, so `from == to` is always reachable.

Return the answers, in the order of the queries.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= roads.length <= 10^5`, `1 <= queries.length <= 10^5`
- `0 <= a, b, from, to < n`
- `1 <= depth <= 10^9`, `0 <= limit <= 10^9`

**Example 1**

Input: n = 4, roads = [[0, 1, 2], [1, 2, 5], [2, 3, 3]], queries = [[0, 2, 4], [0, 2, 5], [2, 3, 3], [0, 3, 10]]
Output: [false, true, true, true]

With clearance 4 the road 1–2 (depth 5) is impassable, so 0 can't reach 2. With 5 it can.

**Example 2**

Input: n = 2, roads = [], queries = [[0, 1, 100], [1, 1, 0]]
Output: [false, true]

**Example 3**

Input: n = 3, roads = [[0, 1, 7], [0, 1, 1]], queries = [[0, 1, 1], [1, 2, 9]]
Output: [true, false]

The shallow second road between 0 and 1 is enough; town 2 has no roads.
