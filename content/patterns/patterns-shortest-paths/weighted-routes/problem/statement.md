An emergency alert starts at relay `source` in a network of `n` relays, numbered `0` to `n - 1`. Each entry
`links[i] = [a, b, delay]` is a **one-way** link: an alert at relay `a` reaches relay `b` after `delay` milliseconds. Every
relay forwards the alert along all its outgoing links as soon as it receives it.

The listed `stations` must all receive the alert. Return the time, in milliseconds, at which the last listed station
receives it, or `-1` if some listed station never does. A station that is the source itself receives it at time 0.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= links.length <= 2 * 10^5`, `0 <= a, b < n`, `0 <= delay <= 10^9`
- `1 <= stations.length <= n`, `0 <= stations[i] < n`, `0 <= source < n`

**Example 1**

Input: n = 4, links = [[0, 1, 2], [0, 2, 9], [1, 2, 3], [2, 3, 1]], source = 0, stations = [2, 3]
Output: 6

Relay 2 receives the alert at 5 ms (0 → 1 → 2) and relay 3 at 6 ms.

**Example 2**

Input: n = 3, links = [[0, 1, 4]], source = 0, stations = [1, 2]
Output: -1

No link leads to relay 2.

**Example 3**

Input: n = 3, links = [[0, 1, 4]], source = 0, stations = [0]
Output: 0
