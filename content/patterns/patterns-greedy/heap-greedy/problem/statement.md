A training centre runs self-paced workshops. Workshop `i` takes `hours[i]` hours of focused work and its online room
**closes** at hour `closes[i]`: it counts only if you finish it by then. You start at hour 0, work on one workshop at a time,
and never stop in the middle of one.

Return the largest number of workshops you can complete.

**Constraints**

- `0 <= hours.length == closes.length <= 10^5`
- `1 <= hours[i] <= 10^4`
- `1 <= closes[i] <= 10^9`

**Example 1**

Input: hours = [3, 2, 4, 1], closes = [3, 4, 9, 5]
Output: 3

Workshops 1, 3 and 2 in that order finish at hours 2, 3 and 7, each before its room closes. All four would need 10 hours, and
the first two can't both finish by hour 4.

**Example 2**

Input: hours = [5, 5], closes = [4, 4]
Output: 0

**Example 3**

Input: hours = [2, 3, 1], closes = [10, 10, 10]
Output: 3
