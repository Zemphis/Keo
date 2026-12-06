A coworking space runs meetings in different rooms but shares one pool of chairs. Meeting `i` is
`meetings[i] = [start, end, chairs]`: it uses `chairs` chairs from time `start` up to (but not including) time `end`.
Chairs freed by a meeting ending at time `t` can be used by a meeting starting at time `t`.

Return the largest number of chairs in use at the same time.

**Constraints**

- `1 <= meetings.length <= 10^5`
- `0 <= start < end <= 10^9`
- `1 <= chairs <= 10^6`

**Example 1**

Input: meetings = [[0, 30, 4], [5, 10, 2], [15, 20, 3]]
Output: 7

During [15, 20) the first and third meetings together use 7 chairs.

**Example 2**

Input: meetings = [[0, 10, 5], [10, 20, 5]]
Output: 5

The second meeting starts exactly when the first ends, so they never overlap.

**Example 3**

Input: meetings = [[2, 3, 1]]
Output: 1
