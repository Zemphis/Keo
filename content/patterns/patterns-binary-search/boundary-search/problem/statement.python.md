During a drought a reservoir's water level is recorded each morning; `levels[i]` is the level on day `i`. With no rain,
the level never rises, so `levels` is **non-increasing**. A town can keep drawing water only while the level is at least
`min_level`.

Return the last day on which the level is at least `min_level`, or `-1` if even day 0 is too low (or there are no
readings). The list can be very long, so use $O(\log n)$ time.

**Constraints**

- `0 <= levels.length <= 10^5`
- `-10^9 <= levels[i], min_level <= 10^9`
- `levels` is non-increasing

**Example 1**

Input: levels = [90, 75, 75, 60, 40], min_level = 70
Output: 2

Days 0 to 2 are at or above 70; day 3 drops to 60.

**Example 2**

Input: levels = [50, 40], min_level = 60
Output: -1

**Example 3**

Input: levels = [8, 8, 8], min_level = 8
Output: 2

Every day is exactly at the limit, which still counts.
