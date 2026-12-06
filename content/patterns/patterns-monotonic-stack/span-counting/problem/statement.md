A trail runs in a loop along a mountain ridge with `n` checkpoints numbered `0` to `n - 1` in running direction; after
checkpoint `n - 1` the trail returns to checkpoint `0`. `elevation[i]` is the height of checkpoint `i`.

For each checkpoint, a runner wants to know the **next checkpoint ahead** (continuing around the loop if needed) that is
**strictly higher**. Return its index, or `-1` if no checkpoint on the whole loop is higher.

**Constraints**

- `1 <= elevation.length <= 10^5`
- `0 <= elevation[i] <= 10^9`

**Example 1**

Input: elevation = [3, 8, 1, 5]
Output: [1, -1, 3, 1]

From checkpoint 3 (height 5) the trail continues to 0 (height 3), then 1 (height 8), the first higher one. Checkpoint 1 is
the highest point.

**Example 2**

Input: elevation = [2, 2, 2]
Output: [-1, -1, -1]

**Example 3**

Input: elevation = [1, 9]
Output: [1, -1]
