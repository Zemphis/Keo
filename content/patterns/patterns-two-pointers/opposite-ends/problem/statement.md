A gym sells dumbbells in pairs, and a customer wants two dumbbells (different items from the rack) whose combined weight
is as close as possible to `target` kilograms. The rack's weights are listed in `weights`, sorted in non-decreasing
order.

Return the smallest possible value of `|weights[i] + weights[j] - target|` over all pairs `i < j`.

**Constraints**

- `2 <= weights.length <= 10^5`
- `-10^9 <= weights[i] <= 10^9`, sorted in non-decreasing order (negative values represent counterweights)
- `-2 * 10^9 <= target <= 2 * 10^9`

**Example 1**

Input: weights = [1, 4, 6, 9, 12], target = 14
Output: 1

1 + 12, 4 + 9 and 6 + 9 are all 1 away from 14; no pair hits it exactly.

**Example 2**

Input: weights = [2, 3], target = 10
Output: 5

**Example 3**

Input: weights = [-5, -1, 3, 8], target = 0
Output: 2

-5 + 3 = -2 and -1 + 3 = 2 are both 2 away.
