Two friends want to order exactly two different dishes from a menu and spend **exactly** their gift card's value,
`budget`. `prices[i]` is the price of dish `i`; several dishes can cost the same.

Return the number of pairs of different dishes `i < j` with `prices[i] + prices[j] == budget`.

**Constraints**

- `1 <= prices.length <= 10^5`
- `0 <= prices[i] <= 10^9`
- `0 <= budget <= 2 * 10^9`

**Example 1**

Input: prices = [3, 7, 5, 5, 2, 8], budget = 10
Output: 3

The pairs are 3 + 7, 5 + 5 and 2 + 8.

**Example 2**

Input: prices = [4, 4, 4], budget = 8
Output: 3

Any two of the three dishes work.

**Example 3**

Input: prices = [1, 2, 3], budget = 100
Output: 0
