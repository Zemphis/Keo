A warehouse ships liquid in sealed boxes. There are `k` box types: a box of type `i` holds exactly `sizes[i]` litres and
costs `costs[i]`. Any number of boxes of each type may be used. An order of `volume` litres must be packed **exactly** (no
partly filled boxes).

Return the cheapest total cost to pack the order, or `-1` if no combination of boxes adds up to exactly `volume`. An order of
0 litres costs nothing.

**Constraints**

- `1 <= k <= 100`, `sizes.length == costs.length == k`
- `1 <= sizes[i] <= 10^4`
- `0 <= costs[i] <= 10^9`
- `0 <= volume <= 10^4`

**Example 1**

Input: sizes = [3, 5], costs = [4, 6], volume = 11
Output: 14

Two 3-litre boxes and one 5-litre box: 4 + 4 + 6.

**Example 2**

Input: sizes = [4, 6], costs = [1, 1], volume = 7
Output: -1

Even-sized boxes can't make 7 litres.

**Example 3**

Input: sizes = [2], costs = [9], volume = 0
Output: 0
