A help desk has one clerk. Customer `i` arrives at time `arrival[i]` and needs `duration[i]` minutes of help. The clerk
helps one customer at a time, without interruption, and picks the next customer like this:

- When the clerk becomes free, they choose among the customers who have **already arrived** (arrival time at most the
  current time) and haven't been helped yet.
- They pick the one with the **shortest** duration. Ties go to the earlier arrival, then to the smaller index.
- If nobody is waiting, the clerk waits until the next customer arrives.

The clerk starts free at time 0. Return the customers' indices in the order they are helped.

**Constraints**

- `0 <= n <= 2 * 10^4`, where `n = len(arrival) == len(duration)`
- `0 <= arrival[i] <= 10^9`
- `1 <= duration[i] <= 1000`

**Example 1**

Input: arrival = [0, 1, 2, 3], duration = [5, 3, 1, 2]
Output: [0, 2, 3, 1]

At time 0 only customer 0 is there, so they're helped until time 5. By then customers 1, 2 and 3 are waiting, and the
shortest jobs go first: 2 (1 minute), then 3 (2 minutes), then 1.

**Example 2**

Input: arrival = [4, 0], duration = [1, 2]
Output: [1, 0]

Customer 1 is helped from 0 to 2. The desk is then empty until customer 0 arrives at time 4.

**Example 3**

Input: arrival = [], duration = []
Output: []
