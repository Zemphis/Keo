A greenhouse sensor records one temperature reading per minute. A stretch of consecutive readings is **steady** if
every reading differs from the one right before it by at most `k` degrees (in either direction).

Given the readings in order and the tolerance `k`, return the length of the longest steady stretch. A single
reading on its own is a steady stretch of length 1. If there are no readings, return 0.

**Constraints**

- `0 <= readings.size() <= 100000`
- `-1000000000 <= readings[i] <= 1000000000`
- `0 <= k <= 2000000000`

**Example 1**

Input: `readings = [20, 21, 23, 30, 31, 31, 29]`, `k = 2`

Output: `4`

The jump from 23 to 30 breaks the first stretch `[20, 21, 23]`. The stretch `[30, 31, 31, 29]` changes by 1, 0 and 2,
all within 2, so it has length 4.

**Example 2**

Input: `readings = [5, 5, 5]`, `k = 0`

Output: `3`

**Example 3**

Input: `readings = [1, 10, 1, 10]`, `k = 3`

Output: `1`

Every neighbouring pair differs by 9, so no stretch is longer than a single reading.
