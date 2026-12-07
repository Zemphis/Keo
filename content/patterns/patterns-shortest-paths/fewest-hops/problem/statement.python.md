On a social network with `n` members, numbered `0` to `n - 1`, each entry `friendships[i] = [a, b]` means `a` and `b` are
friends (friendship goes both ways). A member can be introduced to a friend of a friend, and so on, one friendship at a
time.

Return the smallest number of friendships on a chain from member `from_` to member `to`, or `-1` if they aren't connected.
If `from_ == to`, return 0.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= friendships.length <= 2 * 10^5`
- `0 <= a, b, from_, to < n` (the list may contain repeats or a member befriending themselves)

**Example 1**

Input: n = 5, friendships = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 2]], from_ = 0, to = 2
Output: 2

0 knows 1, who knows 2.

**Example 2**

Input: n = 3, friendships = [[0, 1]], from_ = 0, to = 2
Output: -1

**Example 3**

Input: n = 2, friendships = [[0, 1]], from_ = 1, to = 1
Output: 0
