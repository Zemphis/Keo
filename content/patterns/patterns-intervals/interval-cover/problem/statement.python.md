Several cameras recorded parts of a match. Clip `i` covers the time from `clips[i][0]` to `clips[i][1]` seconds, both ends
included. An editor wants to stitch together a recording of the **whole match**, from second `0` to second `match_length`,
using as few clips as possible. Clips may overlap (overlapping parts are trimmed), and consecutive chosen clips must at least
touch, so there are no gaps.

Return the minimum number of clips needed, or `-1` if the match can't be fully covered.

**Constraints**

- `1 <= clips.length <= 10^5`
- `0 <= clips[i][0] <= clips[i][1] <= 10^9`
- `1 <= match_length <= 10^9`

**Example 1**

Input: clips = [[0, 3], [2, 7], [6, 10], [1, 4], [5, 8]], match_length = 10
Output: 3

[0, 3], [2, 7] and [6, 10] cover the match. No two clips do.

**Example 2**

Input: clips = [[0, 1], [1, 2]], match_length = 5
Output: -1

Nothing covers second 2 onwards.

**Example 3**

Input: clips = [[2, 8], [0, 3], [7, 12]], match_length = 10
Output: 3
