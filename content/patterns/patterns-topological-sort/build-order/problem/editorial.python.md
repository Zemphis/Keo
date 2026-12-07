## Intuition

The robot is running Kahn's algorithm with a tie rule: among parts whose prerequisites are all installed, pick the smallest.
A min-heap of available parts implements exactly that.

## Algorithm

1. Build edges `a → b` and in-degrees.
2. Push every part with in-degree 0 into a min-heap.
3. Repeatedly pop the smallest part, append it to the order, and decrement the in-degrees of the parts that need it;
   push those that reach 0.
4. If the order has fewer than `n` parts, return an empty list.

## Why it's correct

The heap always contains exactly the parts that are installable right now, so each appended part respects every rule, and
the robot's choice (the smallest installable part) is what the heap returns. Parts on a cycle never become installable, so a
short order signals an impossible rule set.

## Complexity

- Time: $O((n + m) \log n)$ for $m$ rules.
- Space: $O(n + m)$.

## Common mistakes

Using a plain queue, which produces a valid order but not the robot's order. Sorting the final order, which can violate
rules. Returning the partial order when a cycle exists.

```python
import heapq


def assembly_order(n: int, rules: list[list[int]]) -> list[int]:
    after = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in rules:
        after[a].append(b)
        indeg[b] += 1
    ready = [p for p in range(n) if indeg[p] == 0]  # smallest available part first
    heapq.heapify(ready)
    order = []
    while ready:
        p = heapq.heappop(ready)
        order.append(p)
        for q in after[p]:
            indeg[q] -= 1
            if indeg[q] == 0:
                heapq.heappush(ready, q)
    return order if len(order) == n else []  # a cycle blocks some parts
```
