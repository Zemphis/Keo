An office has `n` computers, numbered `0` to `n - 1`, initially not connected at all: each computer is its own network.
Technicians lay network cables one at a time; `cables[i] = [a, b]` connects computers `a` and `b`. Computers are in the
same network when a path of cables joins them.

After each cable is laid, report how many separate networks there are. Return these counts in order.

**Constraints**

- `1 <= n <= 10^5`
- `1 <= cables.length <= 10^5`
- `cables[i].length == 2`, `0 <= a, b < n` (a cable may connect a computer to itself, or repeat an earlier cable)

**Example 1**

Input: n = 4, cables = [[0, 1], [2, 3], [1, 0], [1, 2]]
Output: [3, 2, 2, 1]

The first two cables each merge two networks. The third connects computers already joined. The last links {0, 1} with
{2, 3}.

**Example 2**

Input: n = 3, cables = [[0, 0]]
Output: [3]

A cable from a computer to itself changes nothing.

**Example 3**

Input: n = 5, cables = [[0, 4], [4, 3], [3, 2], [2, 1]]
Output: [4, 3, 2, 1]
