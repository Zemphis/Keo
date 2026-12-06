A lab door logs a badge ID every time someone passes through it, in either direction. Everyone starts outside. At the end of
the day, exactly one person is still inside the lab, so their badge appears an **odd** number of times in the log; every
other badge appears an even number of times.

Given the list `scans`, return the badge ID of the person still inside. Use $O(1)$ extra space.

**Constraints**

- `1 <= scans.length <= 10^5`
- `0 <= scans[i] <= 2^31 - 1`
- Exactly one badge ID appears an odd number of times.

**Example 1**

Input: scans = [4, 7, 4, 9, 7]
Output: 9

**Example 2**

Input: scans = [12]
Output: 12

**Example 3**

Input: scans = [5, 5, 5]
Output: 5

Badge 5 went in, came out and went in again.
