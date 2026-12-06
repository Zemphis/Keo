A radio station's playlist is a list of songs, where `artists[i]` is the id of the artist of song `i`. Listeners
complain when an artist is overplayed, so the station wants long stretches of **consecutive** songs in which **no
artist appears more than `k` times**.

Return the length of the longest such stretch.

**Constraints**

- `1 <= artists.length <= 10^5`
- `1 <= artists[i] <= 10^9`
- `1 <= k <= 10^5`

**Example 1**

Input: artists = [1, 2, 1, 1, 3, 2], k = 2
Output: 5

Songs 1 to 5, [2, 1, 1, 3, 2], play artists 1 and 2 twice each. The whole playlist plays artist 1 three times.

**Example 2**

Input: artists = [7, 7, 7, 7], k = 1
Output: 1

Every stretch of two songs plays artist 7 twice.

**Example 3**

Input: artists = [4, 5, 6], k = 1
Output: 3

All three artists are different.
