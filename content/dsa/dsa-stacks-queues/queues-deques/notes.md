---
id: queues-deques
version: 1
---

# Queues and deques

A queue is a line: items join at the back and leave from the front, so the first in is the first out (**FIFO**). Where
a stack handles "most recent first", a queue handles "in the order they arrived": tasks waiting to run, requests to
serve, and the frontier of a breadth-first search. A **deque** (double-ended queue) allows both ends, which makes it
the tool behind a few elegant tricks.

## std::queue

`std::queue<T>` gives `push` (to the back), `front`, `pop` (from the front), `back`, `empty` and `size`, all $O(1)$.

```cpp
std::queue<int> q;
q.push(1); q.push(2); q.push(3);
int first = q.front();   // 1
q.pop();                 // now 2, 3
```

> [!warning] Don't use a vector as a queue
> Removing from the front of a `vector` with `erase(begin())` shifts every element: $O(n)$ per pop. Use `std::queue`
> or `std::deque`, or keep a "head" index into the vector and never erase.

## std::deque

`std::deque<T>` supports `push_front`, `push_back`, `pop_front`, `pop_back`, `front`, `back` in $O(1)$, plus indexing
with `[]`. It stores elements in fixed-size blocks, so growing at either end never moves existing elements.
`std::queue` is in fact a thin adapter over a `deque` by default.

## Queues and BFS

Breadth-first search explores a graph in layers: first the start, then everything one step away, then two steps, and
so on. A queue produces exactly that order, because nodes discovered earlier (closer) are processed before nodes
discovered later (farther):

```cpp
std::queue<int> q;
q.push(start);
dist[start] = 0;
while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u])
        if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
}
```

Using a stack here would give depth-first order instead, and the distances would no longer be shortest.

## The monotonic deque: sliding-window maximum

For "the maximum of every window of size k", a running variable fails (when the max leaves, what is next?). A deque of
**indices whose values are decreasing** solves it in $O(n)$:

```cpp
std::deque<int> dq;                 // indices, values decreasing from front to back
for (int i = 0; i < n; i++) {
    while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();  // they can never be a max again
    dq.push_back(i);
    if (dq.front() <= i - k) dq.pop_front();                     // fell out of the window
    if (i >= k - 1) maxes.push_back(a[dq.front()]);
}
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

- A queue is FIFO: push at the back, pop from the front, $O(1)$ with `std::queue`.
- A deque adds both-ends access in $O(1)$; never pop the front of a `vector`.
- BFS needs a queue: it processes nodes in order of distance.
- A monotonic deque gives every window's maximum in $O(n)$.
- Two stacks make a queue with $O(1)$ amortized operations, because each element moves once.
