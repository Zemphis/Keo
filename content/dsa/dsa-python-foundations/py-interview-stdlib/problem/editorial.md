## Intuition

Each time the clerk is free, we need the "smallest" waiting customer, while new customers keep joining the waiting
group. A min-heap does exactly this: push customers as they arrive, pop the best one when the clerk is free.

## Algorithm

1. Sort the indices by arrival time. `k` points at the next customer who hasn't arrived yet.
2. Keep a min-heap of `(duration, arrival, index)` for customers who have arrived and are waiting, and a clock `now`.
3. Until everyone is helped:
   - If the heap is empty, move `now` forward to the next arrival (the clerk waits).
   - Push every customer with `arrival <= now`.
   - Pop the top of the heap: record its index and add its duration to `now`.

## Why it's correct

When the clerk becomes free at time `now`, the heap holds exactly the customers who have arrived and haven't been
helped: everyone with arrival at most `now` was pushed, and helped customers were popped. Tuples compare by duration,
then arrival, then index, which is the clerk's rule, so the popped customer is the one the rules pick. If nobody is
waiting, jumping to the next arrival skips only idle time.

## Complexity

- Time: $O(n \log n)$: the sort, plus one push and one pop per customer.
- Space: $O(n)$.

## Common mistakes

Picking the shortest job among **all** customers, including ones who haven't arrived. Forgetting the idle case, which
makes the loop pop from an empty heap. Pushing only the duration and losing which customer it was.

```python
import heapq


def serve_order(arrival: list[int], duration: list[int]) -> list[int]:
    order = sorted(range(len(arrival)), key=lambda i: arrival[i])
    waiting = []
    now = 0
    k = 0
    served = []
    while len(served) < len(arrival):
        if not waiting and now < arrival[order[k]]:
            now = arrival[order[k]]
        while k < len(order) and arrival[order[k]] <= now:
            i = order[k]
            heapq.heappush(waiting, (duration[i], arrival[i], i))
            k += 1
        _, _, i = heapq.heappop(waiting)
        served.append(i)
        now += duration[i]
    return served
```
