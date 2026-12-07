Crates come off a conveyor belt in a fixed order; `weights[i]` is the weight of crate `i`. They are loaded into at most
`trucks` trucks: the first truck takes the first few crates, the next truck the next few, and so on (crates can't be
reordered or skipped, and a truck may stay empty). Each truck can carry **at most `max_crates` crates**.

The heaviest-loaded truck determines how strong the trucks must be. Return the smallest possible weight of the heaviest
truck's load.

**Constraints**

- `1 <= weights.length <= 10^5`
- `0 <= weights[i] <= 10^9`
- `1 <= trucks, max_crates <= 10^5`
- `trucks * max_crates >= weights.length` (all crates can always be loaded)

**Example 1**

Input: weights = [6, 3, 9, 4, 7], trucks = 2, max_crates = 5
Output: 18

Load [6, 3, 9] (18) and [4, 7] (11).

**Example 2**

Input: weights = [6, 3, 9, 4, 7], trucks = 3, max_crates = 2
Output: 11

Each truck holds at most two crates: [6, 3], [9] and [4, 7] gives loads 9, 9 and 11.

**Example 3**

Input: weights = [4, 4, 4, 4], trucks = 4, max_crates = 1
Output: 4
