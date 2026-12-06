A sensor stores distinct readings in a circular log. The readings were taken in increasing order, but the log was saved
starting from an arbitrary position, so `readings` is a **sorted array that has been rotated**: for example `[10, 20, 30,
40, 50]` might be stored as `[40, 50, 10, 20, 30]`. (It may also not be rotated at all.)

Return how many readings are **strictly less than** `x`, in $O(\log n)$ time.

**Constraints**

- `1 <= readings.length <= 10^5`
- `-10^9 <= readings[i], x <= 10^9`
- all readings are distinct; `readings` is a rotation of an increasing array

**Example 1**

Input: readings = [40, 50, 10, 20, 30], x = 35
Output: 3

10, 20 and 30 are below 35.

**Example 2**

Input: readings = [3, 1, 2], x = 1
Output: 0

**Example 3**

Input: readings = [5], x = 9
Output: 1
