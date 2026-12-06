A city wants to connect `n` sites (numbered `0` to `n - 1`) with fibre. Each entry `links[i] = [a, b, cost]` is a
possible cable between sites `a` and `b` (data flows both ways). Data can travel through other sites, so the network only
needs **every site connected to every other**, directly or indirectly.

Return the minimum total cost of cables that connects all the sites, or `-1` if it can't be done. A single site needs no
cables.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= links.length <= 2 * 10^5`
- `links[i].length == 3`, `0 <= a, b < n`, `1 <= cost <= 10^9`
- there may be several possible cables between the same sites, or a cable from a site to itself

**Example 1**

Input: n = 4, links = [[0, 1, 1], [1, 2, 4], [0, 2, 3], [2, 3, 2], [1, 3, 5]]
Output: 6

Cables 0-1 (1), 2-3 (2) and 0-2 (3) connect everything.

**Example 2**

Input: n = 3, links = [[0, 1, 5]]
Output: -1

Site 2 has no possible cable.

**Example 3**

Input: n = 1, links = []
Output: 0
