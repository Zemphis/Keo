A lab protocol has `n` steps, numbered `0` to `n - 1`. Each rule `rules[i] = [a, b]` says step `a` must be completed before
step `b` can start. The rules were typed in by hand and may contain mistakes, including rules that make a step wait for
itself.

Return `True` if there is an order that completes every step while respecting all rules, and `False` otherwise.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= rules.length <= 2 * 10^5`
- `rules[i].length == 2`, `0 <= a, b < n`; rules may repeat

**Example 1**

Input: n = 3, rules = [[0, 1], [1, 2]]
Output: True

Run 0, then 1, then 2.

**Example 2**

Input: n = 3, rules = [[0, 1], [1, 2], [2, 0]]
Output: False

Each step waits for another in a circle.

**Example 3**

Input: n = 4, rules = []
Output: True
