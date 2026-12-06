A robot assembles a product from `n` parts, numbered `0` to `n - 1`. Each rule `rules[i] = [a, b]` says part `a` must be
installed before part `b`. Whenever several parts could be installed next, the robot always picks the one with the
**smallest number**.

Return the order in which the robot installs the parts, or an empty list if the rules make it impossible to install every
part.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= rules.length <= 2 * 10^5`
- `rules[i].length == 2`, `0 <= a, b < n`

**Example 1**

Input: n = 4, rules = [[2, 0], [1, 0], [3, 1]]
Output: [2, 3, 1, 0]

Parts 2 and 3 are free at the start, so 2 goes first, then 3. That frees 1, and finally 0.

**Example 2**

Input: n = 3, rules = []
Output: [0, 1, 2]

**Example 3**

Input: n = 2, rules = [[0, 1], [1, 0]]
Output: []
