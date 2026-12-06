An analyst has a product's price for each day: `prices[i]` is the price on day `i`. A **big drop** is a pair of days
`i < j` where the price on the later day is lower by **more than** `d`, that is `prices[i] - prices[j] > d`.

Return the number of big drops. The days in a pair don't need to be consecutive.

**Constraints**

- `1 <= prices.length <= 10^5`
- `-10^9 <= prices[i] <= 10^9`
- `0 <= d <= 10^9`

**Example 1**

Input: prices = [5, 1, 4, 2], d = 1
Output: 3

The pairs are (5, 1), (5, 2) and (4, 2). The pair (5, 4) drops by exactly 1, which is not more than `d`.

**Example 2**

Input: prices = [1, 2, 3], d = 0
Output: 0

Prices only rise.

**Example 3**

Input: prices = [9, 9, 9], d = 0
Output: 0

Equal prices are not a drop.
