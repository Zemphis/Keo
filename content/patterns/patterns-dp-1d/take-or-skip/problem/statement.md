A podcast has `n` possible ad slots in a row; `offers[i]` is what an advertiser pays to air an ad in slot `i`. Listeners
hate ads close together, so any two aired ads must have **at least two empty slots between them** (if slot `i` airs an ad,
slots `i + 1` and `i + 2` must not).

Return the largest total revenue (airing no ads at all earns 0).

**Constraints**

- `0 <= offers.length <= 10^5`
- `0 <= offers[i] <= 10^9`

**Example 1**

Input: offers = [4, 2, 7, 3, 9, 5]
Output: 13

Air slots 0 and 4 (4 + 9). Slots 2 and 5 would give 12.

**Example 2**

Input: offers = [5, 5, 5]
Output: 5

Any two slots are fewer than three apart, so only one ad fits.

**Example 3**

Input: offers = []
Output: 0
