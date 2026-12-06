An old lighthouse has a staircase of `n` stairs above the ground floor (stair 0). A climber may move up by any of the
sizes listed in `steps` in one move (for example `steps = [1, 3]` allows climbing one or three stairs at a time). Some
stairs are rotten: the stairs listed in `broken` can be stepped **over** but never stood on.

Count the different sequences of moves that take the climber from stair 0 to exactly stair `n`. Return the count modulo
$10^9 + 7$.

**Constraints**

- `1 <= n <= 10^5`
- `1 <= steps.length <= 10`, `1 <= steps[i] <= n`, all distinct
- `0 <= broken.length <= 10^4`, `1 <= broken[i] <= n` (stair `n` itself may be broken, making the answer 0)

**Example 1**

Input: n = 4, steps = [1, 2], broken = [2]
Output: 1

The only way avoids stair 2: climb 1, then 2 (to stair 3), then 1.

**Example 2**

Input: n = 5, steps = [2, 3], broken = []
Output: 2

2 then 3, or 3 then 2.

**Example 3**

Input: n = 3, steps = [2], broken = []
Output: 0

Steps of 2 only reach even stairs.
