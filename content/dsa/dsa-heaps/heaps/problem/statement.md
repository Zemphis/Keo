A gaming tournament reports scores one at a time: `scores[i]` is the `i`-th score submitted. The live broadcast shows a
**podium total**: the sum of the `k` highest scores submitted so far (or of all scores, while fewer than `k` have been
submitted).

Return the podium total after each submission.

**Constraints**

- `1 <= scores.length <= 10^5`
- `0 <= scores[i] <= 10^9`
- `1 <= k <= 10^5`

**Example 1**

Input: scores = [5, 1, 8, 3, 9], k = 2
Output: [5, 6, 13, 13, 17]

After 5 and 1 the total is 6. Then 8 replaces 1 (8 + 5 = 13); 3 doesn't make the top two; 9 replaces 5 (9 + 8 = 17).

**Example 2**

Input: scores = [4, 4, 4], k = 1
Output: [4, 4, 4]

**Example 3**

Input: scores = [2, 7], k = 5
Output: [2, 9]

Fewer than five scores have arrived, so every score counts.
