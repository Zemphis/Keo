A vending machine has `n` different snacks; `calories[i]` is the calorie count of snack `i` (a few "snacks" are actually
exercise vouchers with negative values). A **pack** is any non-empty selection of different snacks.

Return how many packs have a total between `lo` and `hi` calories, inclusive. Snacks with the same calorie count are still
different snacks.

**Constraints**

- `1 <= calories.length <= 20`
- `-1000 <= calories[i] <= 1000`
- `-20000 <= lo <= hi <= 20000`

**Example 1**

Input: calories = [3, 1, 4, 2], lo = 5, hi = 6
Output: 4

The packs {3, 2}, {1, 4}, {4, 2} and {3, 1, 2} total 5, 5, 6 and 6.

**Example 2**

Input: calories = [10], lo = 1, hi = 9
Output: 0

**Example 3**

Input: calories = [2, 2, 2], lo = 4, hi = 4
Output: 3

Any two of the three snacks.
