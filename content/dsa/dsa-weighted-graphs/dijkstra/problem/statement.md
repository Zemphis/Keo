A parcel company operates in `n` towns, numbered `0` to `n - 1`. Each entry `roads[i] = [a, b, toll]` is a **one-way**
road from town `a` to town `b` that costs `toll` to use. There may be several roads between the same towns, and a road
may even lead from a town back to itself.

Return the minimum total toll to get a parcel from town `src` to town `dst`, or `-1` if `dst` can't be reached. If
`src == dst`, the answer is 0.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= roads.length <= 2 * 10^5`
- `roads[i].length == 3`, `0 <= a, b < n`, `0 <= toll <= 10^9`
- `0 <= src, dst < n`

**Example 1**

Input: n = 4, roads = [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 5]], src = 0, dst = 3
Output: 8

The route 0 → 2 → 1 → 3 costs 1 + 2 + 5, cheaper than 0 → 1 → 3 at 9.

**Example 2**

Input: n = 3, roads = [[0, 1, 7]], src = 0, dst = 2
Output: -1

No road leads to town 2.

**Example 3**

Input: n = 2, roads = [[0, 1, 3], [1, 0, 1]], src = 1, dst = 1
Output: 0
