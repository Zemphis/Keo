## Intuition

If the frog can reach a stone in at most `k` hops, it can reach every earlier stone in at most `k` hops too (the hop that
passed it could have landed on it). So the stones reachable in at most `k` hops are a block `0..end_k`, and the next block
ends at the farthest stone any of them can spring to. This is breadth-first search where each level is a range, done in a
single scan.

## Algorithm

1. `hops = 0`, `end = 0` (the current block), `far = 0` (the farthest reach from stones seen so far).
2. For `i` from 0 to `n - 2`: update `far = max(far, i + spring[i])`. When `i == end`, the current block is finished: if
   `far <= i`, the frog is stuck, return -1; otherwise `hops += 1`, `end = far`, and stop early if `end >= n - 1`.
3. Return `hops`.

## Why it's correct

By induction, after processing the block for `k` hops, `end` is the last stone reachable with at most `k` hops: every stone in
the block extends the reach by its spring, and no stone outside the block is reachable sooner. The number of hops counted when
the block first covers `n - 1` is therefore the minimum. If a block can't extend past its own end, no later stone is ever
reachable. With `n = 1` the loop doesn't run and the answer is 0.

## Complexity

- Time: $O(n)$.
- Space: $O(1)$.

## Common mistakes

Running the loop to `n - 1`, which counts an extra hop from the last stone. Greedily hopping to the stone with the biggest
spring (it can be beaten by a stone further along with a slightly smaller spring). A BFS over individual edges, which costs
up to $O(n \cdot \max \text{spring})$.

```python
def fewest_hops(spring: list[int]) -> int:
    n = len(spring)
    hops = end = far = 0  # stones up to `end` are reachable with `hops` hops
    for i in range(n - 1):
        far = max(far, i + spring[i])
        if i == end:  # every stone of this level has been looked at
            if far <= i:
                return -1
            hops += 1
            end = far
            if end >= n - 1:
                break
    return hops
```
