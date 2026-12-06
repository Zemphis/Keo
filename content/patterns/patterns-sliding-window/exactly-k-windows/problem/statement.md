A radio station logs the tracks it plays, one per slot: `tracks[i]` is the id of the track in slot `i`. Within a
stretch of consecutive slots, a track is an **echo** if it is played **two or more times** in that stretch.

The station's playlist auditor wants to know how many stretches have **exactly `k` echoes**, meaning exactly `k`
different track ids each appear at least twice in the stretch.

Return the number of stretches `[l, r]` (`0 <= l <= r < n`) with exactly `k` echoes.

**Constraints**

- `1 <= tracks.length <= 10^5`
- `1 <= tracks[i] <= 10^9`
- `0 <= k <= 10^5`

**Example 1**

Input: tracks = [1, 2, 1, 2], k = 1
Output: 2

[1, 2, 1] echoes track 1 and [2, 1, 2] echoes track 2. The whole log echoes both tracks, so it has 2 echoes, not 1.

**Example 2**

Input: tracks = [3, 3, 3], k = 1
Output: 3

[3, 3] (twice) and [3, 3, 3] each echo track 3 once. However often it repeats, track 3 is one echo.

**Example 3**

Input: tracks = [5, 6, 7], k = 0
Output: 6

No track repeats, so all 6 stretches have 0 echoes.
