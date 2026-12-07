---
id: queues-deques
version: 1
---

# Queues and deques

A queue is a line: items join at the back and leave from the front, so the first in is the first out (**FIFO**). Where
a stack handles "most recent first", a queue handles "in the order they arrived": tasks waiting to run, requests to
serve, and the frontier of a breadth-first search. A **deque** (double-ended queue) allows both ends, which makes it
the tool behind a few elegant tricks.

## collections.deque as a queue

Python's queue is `collections.deque`: `append` (to the back), `popleft` (from the front), `q[0]` (peek at the front),
`q[-1]` (the back) and `len(q)`, all $O(1)$.

```python
from collections import deque

q = deque()
q.append(1); q.append(2); q.append(3)
first = q[0]      # 1
q.popleft()       # now 2, 3
```

> [!warning] Don't use a list as a queue
> Removing from the front of a list with `pop(0)` shifts every element: $O(n)$ per pop. Use `deque.popleft()`, or
> keep a "head" index into the list and never remove. (`queue.Queue` is for threads and much slower; don't use it in
> algorithms.)

## Both ends: the deque

`deque` supports `appendleft`, `append`, `popleft`, `pop`, `d[0]` and `d[-1]` in $O(1)$. It stores items in
fixed-size blocks, so growing at either end never moves existing items. Indexing the middle (`d[i]`) is $O(n)$ in the
worst case, so use a list when you need random access.

## Queues and BFS

Breadth-first search explores a graph in layers: first the start, then everything one step away, then two steps, and
so on. A queue produces exactly that order, because nodes discovered earlier (closer) are processed before nodes
discovered later (farther):

```python
queue = deque([start])
dist[start] = 0
while queue:
    u = queue.popleft()
    for v in adj[u]:
        if dist[v] == -1:
            dist[v] = dist[u] + 1
            queue.append(v)
```

Using a stack here would give depth-first order instead, and the distances would no longer be shortest.

## The monotonic deque: sliding-window maximum

For "the maximum of every window of size k", a running variable fails (when the max leaves, what is next?). A deque of
**indices whose values are decreasing** solves it in $O(n)$:

```python
dq = deque()   # indices, values decreasing from front to back
for i in range(n):
    while dq and a[dq[-1]] <= a[i]:
        dq.pop()                     # they can never be a max again
    dq.append(i)
    if dq[0] <= i - k:
        dq.popleft()                 # fell out of the window
    if i >= k - 1:
        maxes.append(a[dq[0]])
```

An element smaller than a newer one can never be the window maximum again (the newer one is larger and stays longer),
so it is removed from the back. The front is always the maximum of the current window. Each index is pushed and
popped at most once.

## A queue from two stacks

A classic question: build a FIFO queue using only two stacks. Push onto an `in` stack. To pop, if the `out` stack is
empty, move everything from `in` to `out` (which reverses the order), then pop from `out`. A single pop may move many
elements, but each element is moved **once** in its life, so the cost is $O(1)$ amortized per operation.

> [!question]- Why does BFS mark a node as visited when it is pushed, not when it is popped?
> Otherwise the same node can be pushed many times by different neighbours before it is popped, wasting time and
> memory.

## Key takeaways

- A queue is FIFO: push at the back, pop from the front, $O(1)$ with `collections.deque` (`append`, `popleft`).
- A deque adds both-ends access in $O(1)$; never `pop(0)` a list.
- BFS needs a queue: it processes nodes in order of distance.
- A monotonic deque gives every window's maximum in $O(n)$.
- Two stacks make a queue with $O(1)$ amortized operations, because each element moves once.
