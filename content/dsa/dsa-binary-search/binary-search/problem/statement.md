A learning platform keeps every member's points in a list sorted in **non-decreasing** order. A badge is awarded to
members whose points lie between `lo` and `hi`, inclusive.

Return how many members qualify. The list can be long, so aim for $O(\log n)$ time. If `lo > hi`, nobody qualifies.

**Constraints**

- `0 <= points.length <= 10^5`
- `-10^9 <= points[i], lo, hi <= 10^9`
- `points` is sorted in non-decreasing order

**Example 1**

Input: points = [1, 3, 3, 5, 8, 9], lo = 3, hi = 8
Output: 4

The members with 3, 3, 5 and 8 points qualify.

**Example 2**

Input: points = [2, 4, 6], lo = 7, hi = 10
Output: 0

Nobody has between 7 and 10 points.

**Example 3**

Input: points = [5, 5, 5, 5], lo = 5, hi = 5
Output: 4
