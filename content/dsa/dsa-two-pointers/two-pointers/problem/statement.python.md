A thermometer logs one reading per minute in `readings`. Before the log is stored, it must be cleaned **in place**:

1. Drop every reading outside the valid range `lo` to `hi` (inclusive); those are sensor glitches.
2. Among the readings that remain, drop any reading equal to the **previous kept** reading, so the stored log only
   records changes.

Keep the remaining readings in their original order. Modify the list `readings` so that it contains exactly the cleaned log (shorten it at the end, e.g. with
`del readings[write:]`), using $O(1)$ extra space. Your function returns nothing.

**Constraints**

- `0 <= readings.length <= 10^5`
- `-10^4 <= readings[i] <= 10^4`
- `-10^4 <= lo <= hi <= 10^4`

**Example 1**

Input: readings = [20, 20, 21, 99, 21, 22], lo = 0, hi = 50
Output: [20, 21, 22]

99 is out of range. The second 20 repeats the kept 20, and the second 21 repeats the kept 21 once 99 is gone.

**Example 2**

Input: readings = [5, -40, 5, 6, 6, 5], lo = -10, hi = 10
Output: [5, 6, 5]

After dropping -40, the readings are 5, 5, 6, 6, 5; repeats of the last kept value are dropped, but 5 can come back
after a 6.

**Example 3**

Input: readings = [100, 200], lo = 0, hi = 50
Output: []

Every reading is out of range.
