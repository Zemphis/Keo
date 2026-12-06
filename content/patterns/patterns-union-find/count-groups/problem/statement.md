A class has `n` students, numbered `0` to `n - 1`. Each entry `pairs[i] = [a, b]` records that students `a` and `b`
studied together. Students belong to the same **study circle** if they are connected through a chain of such pairs (a
studied with b, b with c, and so on). A student who studied with nobody forms a circle alone.

Return the number of study circles.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= pairs.length <= 2 * 10^5`
- `pairs[i].length == 2`, `0 <= a, b < n` (pairs may repeat, and `a` may equal `b`)

**Example 1**

Input: n = 5, pairs = [[0, 1], [1, 2], [3, 4]]
Output: 2

The circles are {0, 1, 2} and {3, 4}.

**Example 2**

Input: n = 3, pairs = []
Output: 3

**Example 3**

Input: n = 4, pairs = [[0, 1], [2, 3], [1, 2]]
Output: 1
