A recording studio receives booking requests. Request `i` is `requests[i] = [start, end, pay]`: the client wants the
studio from time `start` up to (but not including) time `end`, and will pay `pay`. The studio can host only one booking
at a time, so accepted requests must not overlap; a booking ending at time `t` and another starting at `t` are fine.

Return the maximum total pay the studio can earn by accepting a set of non-overlapping requests.

**Constraints**

- `0 <= requests.length <= 10^5`
- `0 <= start < end <= 10^9`
- `1 <= pay <= 10^9`

**Example 1**

Input: requests = [[1, 4, 50], [3, 6, 60], [5, 8, 30], [4, 7, 40]]
Output: 90

Accept [1, 4) and [4, 7): they touch but don't overlap.

**Example 2**

Input: requests = [[0, 10, 5], [0, 5, 3], [5, 10, 3]]
Output: 6

Two half-day bookings pay more than the full day.

**Example 3**

Input: requests = [[2, 3, 7]]
Output: 7
