In an office of `n` people, numbered `0` to `n - 1`, each person who hears a rumour passes it to exactly one colleague:
person `i` always tells person `tells_next[i]` (possibly themselves). A rumour starts with person `start` and keeps being
passed along forever, so eventually it starts circulating around a loop of people.

Return two numbers `[tail, loop]`:

- `tail`: how many people hear the rumour **before** it first reaches someone on the loop (0 if `start` is on the loop);
- `loop`: how many people are on the loop.

Try to use $O(1)$ extra memory.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= tells_next[i] < n`
- `0 <= start < n`

**Example 1**

Input: tells_next = [1, 2, 3, 4, 2], start = 0
Output: [2, 3]

The rumour goes 0 → 1 → 2 → 3 → 4 → 2 → …: persons 0 and 1 hear it first, then it circulates among 2, 3 and 4.

**Example 2**

Input: tells_next = [0], start = 0
Output: [0, 1]

The only person keeps telling themselves.

**Example 3**

Input: tells_next = [1, 0, 1], start = 2
Output: [1, 2]

Person 2 tells 1, and the rumour then bounces between 1 and 0.
