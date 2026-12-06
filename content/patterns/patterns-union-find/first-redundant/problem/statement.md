Engineers are connecting `n` villages, numbered `0` to `n - 1`, to one power grid. Cables are laid one at a time in the
order given: `cables[i] = [a, b]` connects villages `a` and `b`. Power flows along any chain of cables.

Return how many cables have been laid at the moment **every** village is first connected to every other village. If the
cables never connect all villages, return `-1`. A single village is connected without any cables, so return `0` when `n` is 1.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= cables.length <= 2 * 10^5`
- `cables[i].length == 2`, `0 <= a, b < n`

**Example 1**

Input: n = 4, cables = [[0, 1], [2, 3], [0, 1], [1, 3], [0, 2]]
Output: 4

After the fourth cable, {0, 1} and {2, 3} are joined. The third cable repeated an existing connection.

**Example 2**

Input: n = 3, cables = [[0, 1]]
Output: -1

Village 2 is never connected.

**Example 3**

Input: n = 1, cables = []
Output: 0
