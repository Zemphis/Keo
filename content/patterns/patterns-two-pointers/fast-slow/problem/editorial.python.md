## Intuition

Every person passes the rumour to exactly one other, so the rumour's path is a walk along `next` pointers over a finite
set: a tail leading into a loop. Floyd's fast/slow pointers find the loop with constant memory.

## Algorithm

1. **Meet**: `slow` moves one step, `fast` two, until they are equal. This happens inside the loop.
2. **Find the entrance**: reset `slow` to `start`; move both one step at a time. They meet at the first person on the
   loop, and the number of steps is the tail length.
3. **Measure the loop**: from the entrance, follow `tells_next` until returning, counting people.

## Why it's correct

Let the tail have $\mu$ people and the loop $\lambda$. When the pointers first meet, `slow` has taken $k$ steps and `fast`
$2k$, and the difference $k$ is a multiple of $\lambda$. So `slow` sits $k - \mu$ steps into the loop; walking $\mu$ more
steps puts it at $k$ steps into the loop, which is a whole number of laps: the entrance. A pointer starting at `start`
also reaches the entrance after exactly $\mu$ steps, so they meet there, and the step count is $\mu$.

## Complexity

- Time: $O(\mu + \lambda) \le O(n)$.
- Space: $O(1)$.

## Common mistakes

Using a `while (slow != fast)` loop for phase 1 without moving first: both start equal, so the loop never runs. Counting
the entrance itself as part of the tail. A visited array also solves the problem in $O(n)$ space, which is acceptable but
misses the point of the exercise.

```python
def rumour_shape(tells_next: list[int], start: int) -> list[int]:
    nxt = tells_next
    # Phase 1: slow moves 1 step, fast moves 2, until they meet inside the loop.
    slow = nxt[start]
    fast = nxt[nxt[start]]
    while slow != fast:
        slow = nxt[slow]
        fast = nxt[nxt[fast]]
    # Phase 2: from start and from the meeting point, step together; they meet at the loop's entrance.
    tail = 0
    slow = start
    while slow != fast:
        slow = nxt[slow]
        fast = nxt[fast]
        tail += 1
    # Phase 3: walk once around the loop.
    loop = 1
    x = nxt[slow]
    while x != slow:
        x = nxt[x]
        loop += 1
    return [tail, loop]
```
