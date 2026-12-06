A delivery company has `n` couriers and `n` routes for tomorrow, and every courier must take exactly one route (every route
gets exactly one courier). Courier `i` would spend `cost[i][j]` in fuel on route `j`.

Return the minimum total fuel cost.

**Constraints**

- `1 <= n <= 15`
- `cost` is `n × n`
- `0 <= cost[i][j] <= 10^6`

**Example 1**

Input: cost = [[4, 1, 3], [2, 0, 5], [3, 2, 2]]
Output: 5

Courier 0 takes route 1 (1), courier 1 takes route 0 (2), courier 2 takes route 2 (2).

**Example 2**

Input: cost = [[7]]
Output: 7

**Example 3**

Input: cost = [[1, 2], [3, 4]]
Output: 5

Both assignments cost 1 + 4 = 5 and 2 + 3 = 5.
