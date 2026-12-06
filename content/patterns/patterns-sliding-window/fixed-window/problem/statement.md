A library records the noise level in its reading room once a minute: `noise[i]` is the level during minute `i`. A
student wants to book the quietest block of exactly `k` consecutive minutes.

Return the **starting minute** of the `k`-minute block with the smallest total noise. If several blocks tie, return
the earliest one.

**Constraints**

- `1 <= k <= noise.length <= 10^5`
- `0 <= noise[i] <= 10^4`

**Example 1**

Input: noise = [4, 2, 7, 1, 3, 9], k = 2
Output: 3

The 2-minute blocks total 6, 9, 8, 4 and 12. The quietest, 4, starts at minute 3.

**Example 2**

Input: noise = [5, 5, 5, 5], k = 3
Output: 0

Both blocks total 15, so the earlier one wins.

**Example 3**

Input: noise = [8, 1, 9], k = 3
Output: 0

The only block is the whole recording.
