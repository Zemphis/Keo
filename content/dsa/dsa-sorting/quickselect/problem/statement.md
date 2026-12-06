Charging stations are spread along a straight highway; `stations[i]` is the position of station `i` (several stations
may share a position). A delivery depot sits at position `depot`. Planners want to know how far the depot is from its
**k-th closest** station.

Return the k-th smallest value of `|stations[i] - depot|` over all stations (k is 1-based: k = 1 is the closest).

Aim for $O(n)$ expected time.

**Constraints**

- `1 <= stations.length <= 10^5`
- `-10^9 <= stations[i], depot <= 10^9`
- `1 <= k <= stations.length`

**Example 1**

Input: stations = [7, 2, 10, 5], depot = 6, k = 2
Output: 1

The distances are 1, 4, 4 and 1. Sorted: 1, 1, 4, 4, so the 2nd smallest is 1.

**Example 2**

Input: stations = [3, 3, 3], depot = 0, k = 3
Output: 3

All three stations are 3 away.

**Example 3**

Input: stations = [-4, 4], depot = 0, k = 1
Output: 4

Both stations are 4 away; the closest is at distance 4.
