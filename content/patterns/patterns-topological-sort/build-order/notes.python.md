---
id: build-order
version: 1
---

# Producing an order

Detecting that an order exists is half the job; often you must **produce** it. A dependency graph usually allows many
valid orders, so problems that need a single checkable answer add a tie-break: "if several tasks are available, do the one
with the smallest number first". That rule makes the answer unique and changes one line of Kahn's algorithm.

## Kahn's algorithm, recording the order

```python
order = []
# ... build adj and indeg as before ...
ready = deque(v for v in range(n) if indeg[v] == 0)
while ready:
    u = ready.popleft()
    order.append(u)
    for v in adj[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            ready.append(v)
if len(order) < n:
    order = []                                 # a cycle: no valid order
```

Any order this produces is valid: a task is appended only after all its prerequisites.

## The smallest order

To get the **lexicographically smallest** valid order (compare orders element by element; the first difference decides),
always take the **smallest available** task. Replace the queue with a min-heap:

```python
ready = [v for v in range(n) if indeg[v] == 0]
heapq.heapify(ready)                           # then heappop / heappush instead of popleft / append
```

Why this is right: the first position must hold some task with in-degree 0, and choosing the smallest one makes the order as
small as possible at that position. After removing it, the same argument applies to the next position, and so on. Choosing
any other available task would make the order larger at the first position where they differ.

Cost: $O((V + E) \log V)$ because of the heap.

## Pitfalls

- **Sorting a finished order** breaks dependencies; the tie rule has to be applied **during** the construction.
- **Reversed edges** produce a reversed and generally invalid order. If the input says `[a, b]` means "a depends on b", the
  edge is `b → a`.
- **Cycles** must produce whatever the problem says (often an empty list), not a partial order.
- The **largest-first** variant uses a max-heap (push `-v`); "by priority, then by id" uses a heap of pairs.

## DFS post-order

DFS also yields an order: append each vertex when it **finishes**, then reverse. It's correct but doesn't naturally give
the lexicographically smallest order. Use Kahn's algorithm when a specific order is required.

> [!question]- Tasks 0..3 with rules 2 → 0, 1 → 0, 3 → 1. What is the smallest valid order?
> 2, 3, 1, 0. Initially 2 and 3 are free; take 2, then 3, which frees 1, then 1, which frees 0.

## Key takeaways

- Kahn's algorithm builds a valid order by appending tasks as their in-degrees reach 0.
- For the lexicographically smallest order, use a min-heap: always take the smallest available task.
- Apply tie rules during construction, never by sorting afterwards.
- A cycle leaves tasks unprocessed: return the problem's "impossible" value.
- $O((V + E) \log V)$ with the heap.
