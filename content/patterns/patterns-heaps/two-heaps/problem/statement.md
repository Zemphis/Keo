A noisy sensor produces integer readings. To smooth them, the firmware reports the **median of every window of `k`
consecutive readings**: for the window of readings `i` to `i + k - 1`, the median is the middle value when `k` is odd, and
the average of the two middle values when `k` is even.

Return the medians of all `n - k + 1` windows, from left to right.

**Constraints**

- `1 <= k <= readings.length <= 10^5`
- `-2^31 <= readings[i] <= 2^31 - 1`
- answers are compared with a tolerance of $10^{-6}$

**Example 1**

Input: readings = [5, 2, 9, 1, 7, 4, 6], k = 3
Output: [5, 2, 7, 4, 6]

The windows are [5, 2, 9], [2, 9, 1], [9, 1, 7], [1, 7, 4] and [7, 4, 6].

**Example 2**

Input: readings = [4, 2, 6, 8], k = 2
Output: [3, 4, 7]

Each window has two readings, so its median is their average.

**Example 3**

Input: readings = [5], k = 1
Output: [5]
