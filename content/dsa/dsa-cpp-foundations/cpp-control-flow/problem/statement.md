A raffle prints a number on each ticket. A ticket is **lucky** when the sum of its digits is divisible by `k`. For example,
with `k = 3`, ticket `123` is lucky because 1 + 2 + 3 = 6 is divisible by 3.

Given the ticket numbers and `k`, return how many tickets are lucky.

**Constraints**

- `0 <= tickets.length <= 10^5`
- `0 <= tickets[i] <= 10^9`
- `1 <= k <= 100`

**Example 1**

Input: tickets = [123, 70, 5, 99], k = 3
Output: 2

123 (digit sum 6) and 99 (digit sum 18) are lucky; 70 (7) and 5 (5) are not.

**Example 2**

Input: tickets = [0, 7, 16, 25], k = 7
Output: 4

The digit sums are 0, 7, 7 and 7, all divisible by 7.

**Example 3**

Input: tickets = [], k = 5
Output: 0
