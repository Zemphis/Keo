Workers are building a flood wall from a row of sandbag piles; pile `i` weighs `piles[i]` kilograms. They may repeatedly pick
two **adjacent** piles and combine them into one pile in the same place, and every combination costs as many coins as the
weight of the new pile. They continue until a single pile remains.

Return the minimum total cost. A single pile costs nothing.

**Constraints**

- `1 <= piles.length <= 100`
- `0 <= piles[i] <= 10^9`

**Example 1**

Input: piles = [3, 1, 2]
Output: 9

Combine 1 and 2 (cost 3), then 3 and 3 (cost 6). Starting with 3 and 1 would cost 4 + 6 = 10.

**Example 2**

Input: piles = [4, 4, 4, 4]
Output: 32

Combine both pairs (8 + 8), then the two 8s (16).

**Example 3**

Input: piles = [7]
Output: 0
