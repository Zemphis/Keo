A small music festival is booking acts. Act `i` charges `fee[i]` and is expected to draw `draw[i]` extra visitors. The
organisers have a total `budget` for fees. Each act can be booked at most once, and the total of the booked fees must not
exceed the budget.

Return the largest total draw they can achieve.

**Constraints**

- `1 <= fee.length == draw.length <= 100`
- `1 <= fee[i] <= 10^4`
- `0 <= draw[i] <= 10^6`
- `0 <= budget <= 10^4`

**Example 1**

Input: fee = [3, 4, 2], draw = [30, 50, 15], budget = 6
Output: 65

Book acts 1 and 2 (fees 4 + 2 = 6, draw 50 + 15). Acts 0 and 1 together cost 7, over budget.

**Example 2**

Input: fee = [5, 5], draw = [10, 10], budget = 4
Output: 0

No act is affordable.

**Example 3**

Input: fee = [1, 2, 3], draw = [6, 10, 12], budget = 5
Output: 22

Acts 1 and 2 (fees 2 + 3) draw 22, more than any other affordable combination.
