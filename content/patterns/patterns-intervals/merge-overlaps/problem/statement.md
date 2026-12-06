A long bookshelf is lit by several lamps. Lamp `i` lights the half-open stretch `[lamps[i][0], lamps[i][1])` of the shelf,
measured in centimetres from the left end. Light from different lamps can overlap.

Return the total length of shelf that is lit by at least one lamp.

**Constraints**

- `0 <= lamps.length <= 10^5`
- `0 <= lamps[i][0] < lamps[i][1] <= 2 * 10^9`

**Example 1**

Input: lamps = [[1, 4], [2, 6], [8, 10]]
Output: 7

[1, 4) and [2, 6) overlap into [1, 6), length 5; [8, 10) adds 2.

**Example 2**

Input: lamps = [[0, 5], [5, 7]]
Output: 7

The two stretches touch, so together they light [0, 7).

**Example 3**

Input: lamps = []
Output: 0
