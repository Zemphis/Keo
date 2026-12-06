A gift shop builds gift sets of exactly **three different items** from its shelf; `prices[i]` is the price of item `i`
(several items may share a price, and negative prices represent vouchers). A customer wants a set whose total price is at
least `lo` and at most `hi`.

Return the number of different sets of three items (three different positions `i < j < k`) whose total is between `lo`
and `hi`, inclusive.

**Constraints**

- `0 <= prices.length <= 3000`
- `-10^6 <= prices[i] <= 10^6`
- `-3 * 10^6 <= lo <= hi <= 3 * 10^6`

**Example 1**

Input: prices = [4, 1, 3, 2], lo = 6, hi = 8
Output: 3

The sets total 8 (4+1+3), 7 (4+1+2), 9 (4+3+2) and 6 (1+3+2); three of them fall in [6, 8].

**Example 2**

Input: prices = [0, 0, 0, 0], lo = 0, hi = 0
Output: 4

All four sets of three items total 0. Items with equal prices are still different items.

**Example 3**

Input: prices = [5, 6], lo = 0, hi = 100
Output: 0

There aren't three items.
