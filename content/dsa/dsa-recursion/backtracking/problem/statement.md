Runners stand in a line for a relay try-out; runner `i` has skill `skill[i]`. The coach wants to pick a squad of exactly
`k` runners whose skills add up to exactly `target`. Runners standing **next to each other** in the line warmed up
together and must not both be picked.

Return every valid squad as a list of runner positions in increasing order. List the squads in lexicographic order
(compare the first positions, then the second, and so on). Return an empty list if there are none.

**Constraints**

- `1 <= skill.length <= 15`
- `0 <= skill[i] <= 100`
- `1 <= k <= skill.length`
- `0 <= target <= 1500`

**Example 1**

Input: skill = [3, 1, 4, 2, 2], k = 2, target = 5
Output: [[0, 3], [0, 4]]

Runner 0 (skill 3) with runner 3 or 4 (skill 2) makes 5. Runners 1 and 2 also sum to 5, but they stand next to each
other.

**Example 2**

Input: skill = [5, 5, 5], k = 2, target = 10
Output: [[0, 2]]

Only runners 0 and 2 are not neighbours.

**Example 3**

Input: skill = [1, 2], k = 2, target = 3
Output: []

The only pair stands side by side.
