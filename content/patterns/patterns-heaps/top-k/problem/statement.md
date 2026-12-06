A tournament has `n` players, numbered `0` to `n - 1` in the order they registered; `scores[i]` is player `i`'s final
score. The organisers want the `k` best players in **ranking order**: a higher score ranks higher, and between equal scores
the player who registered **earlier** (smaller index) ranks higher.

Return the indices of the top `k` players, from first place down.

**Constraints**

- `1 <= k <= n <= 10^5`
- `-10^9 <= scores[i] <= 10^9`

**Example 1**

Input: scores = [50, 80, 70, 80, 60], k = 3
Output: [1, 3, 2]

Players 1 and 3 tie on 80; player 1 registered earlier. Player 2 is third with 70.

**Example 2**

Input: scores = [5, 5, 5], k = 2
Output: [0, 1]

**Example 3**

Input: scores = [9], k = 1
Output: [0]
