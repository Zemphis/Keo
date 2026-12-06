An analyst measures how volatile a stock was by looking at every **period** of consecutive days. For a period, its swing is
the highest price in the period minus the lowest price in the period (a single day has swing 0). `prices[i]` is the price
on day `i`.

Return the sum of the swings of **all** periods `[l, r]` with `0 <= l <= r < n`.

**Constraints**

- `1 <= prices.length <= 10^5`
- `-10^9 <= prices[i] <= 10^9`
- the answer fits in a signed 64-bit integer for the given inputs

**Example 1**

Input: prices = [1, 3, 2]
Output: 5

Swings: [1,3] → 2, [3,2] → 1, [1,3,2] → 2, and the single days are 0. Total 5.

**Example 2**

Input: prices = [4, 4]
Output: 0

**Example 3**

Input: prices = [5]
Output: 0
