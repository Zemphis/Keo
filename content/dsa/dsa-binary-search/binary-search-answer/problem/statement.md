A campground has numbered sites along a river path; `sites[i]` is the position of site `i` in metres (all positions are
different, in no particular order). A hiking group wants to pitch exactly `k` tents at `k` different sites, and they
want privacy: the **smallest distance between any two tents** should be as large as possible.

Return that largest possible minimum distance.

**Constraints**

- `2 <= k <= sites.length <= 10^5`
- `0 <= sites[i] <= 10^9`, all distinct

**Example 1**

Input: sites = [1, 2, 8, 4, 9], k = 3
Output: 3

Tents at 1, 4 and 8 (or 1, 4 and 9) are at least 3 apart. No choice of three sites is 4 apart everywhere.

**Example 2**

Input: sites = [10, 0], k = 2
Output: 10

**Example 3**

Input: sites = [5, 6, 7, 8], k = 4
Output: 1

Every site gets a tent.
