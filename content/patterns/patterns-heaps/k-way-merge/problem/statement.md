A search service splits its data across shards. Each shard returns its matching scores already **sorted in non-decreasing
order**: `shards[s]` is the list from shard `s` (it may be empty). The service needs the `k`-th smallest score among all
shards combined (counting duplicates; `k = 1` is the smallest).

Return that score.

**Constraints**

- `1 <= shards.length <= 10^4`
- `0 <= shards[s].length`, and the total number of scores is between `1` and `10^5`
- `-10^9 <= shards[s][i] <= 10^9`, each shard sorted in non-decreasing order
- `1 <= k <=` the total number of scores

**Example 1**

Input: shards = [[1, 5, 9], [2, 3], [4, 8, 10, 12]], k = 5
Output: 5

Merged, the scores are 1, 2, 3, 4, 5, 8, …; the 5th is 5.

**Example 2**

Input: shards = [[7], [], [7, 7]], k = 2
Output: 7

**Example 3**

Input: shards = [[-3, 0, 4]], k = 3
Output: 4
