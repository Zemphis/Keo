---
id: heaps
version: 1
---

# Heaps and priority queues

Many problems repeatedly need "the smallest (or largest) item so far": the next event in a simulation, the closest
unvisited node, the top scores in a stream. Sorting everything is overkill when items keep arriving and leaving. A
**heap** keeps just enough order to answer that one question in $O(1)$ and update in $O(\log n)$.

## The heap property

A binary **min-heap** is a complete binary tree in which every node is smaller than or equal to its children. So the
root is the minimum. (A max-heap flips the comparison.) Unlike a BST, there is no order between siblings or between
left and right subtrees, which is what makes it cheap to maintain.

## Stored in an array

Because the tree is complete, it packs into an array level by level with no gaps. For a node at index `i` (0-based):

- parent: `(i - 1) / 2`
- children: `2 * i + 1` and `2 * i + 2`

No node objects needed: a plain list is the whole heap.

## Push and pop

**Push** (sift up): append the new value at the end, then swap it with its parent while it is smaller.

**Pop** (sift down): the minimum is at index 0. Move the last element to index 0, shrink the array, then swap it with
its smaller child while it is larger than that child.

```python
def sift_down(h: list[int], i: int) -> None:
    n = len(h)
    while True:
        smallest, l, r = i, 2 * i + 1, 2 * i + 2
        if l < n and h[l] < h[smallest]:
            smallest = l
        if r < n and h[r] < h[smallest]:
            smallest = r
        if smallest == i:
            return
        h[i], h[smallest] = h[smallest], h[i]
        i = smallest
```

Both walk one root-to-leaf path in a tree of height $\log n$: $O(\log n)$. Reading the top is $O(1)$.

**Building** a heap from $n$ unordered values by calling `siftDown` on every non-leaf from the bottom up takes only
$O(n)$, not $O(n \log n)$: most nodes are near the bottom and sift down only a short way. `heapq.heapify(lst)` does this in
place.

## heapq

```python
import heapq

min_heap = []                       # heapq works on a plain list: smallest on top
heapq.heappush(min_heap, 5)
top = min_heap[0]                   # peek
heapq.heappop(min_heap)

max_heap = []                       # no max-heap: push negated values
heapq.heappush(max_heap, -5)
largest = -max_heap[0]
```

`heapq` only provides a **min**-heap (C++'s `priority_queue` is the opposite, a max-heap by default). For a max-heap,
push negated numbers. Tuples compare item by item, so `heappush(h, (dist, node))` pops the smallest distance first,
breaking ties by the node; add a counter as a tie-breaker if the later items can't be compared. There is no way to
update or remove an arbitrary item; when needed, push the new version and skip stale entries when they reach the top
("lazy deletion"). `heapq.nlargest(k, items)` and `nsmallest` do top-k in one call.

## Top-k with a size-k heap

To keep the **k largest** items of a stream, keep a **min**-heap of size at most k. Its top is the smallest of the
current top k, the one to evict:

```python
import heapq

best = []                           # min-heap
for x in stream:
    heapq.heappush(best, x)
    if len(best) > k:
        heapq.heappop(best)         # drop the smallest; the k largest remain
# best[0] is the k-th largest
```

Cost: $O(n \log k)$ time and $O(k)$ space, better than sorting when k is small, and it works on a stream you can't
store. The opposite direction (k smallest) uses a max-heap of size k.

> [!tip] Which heap for top-k?
> It is the opposite of what you might expect: the k **largest** need a **min**-heap, because the heap's job is to know
> which of the kept items to throw away next.

> [!question]- In the array [1, 3, 2, 7, 4], what are the children of the element 3?
> 3 is at index 1, so its children are at indices 3 and 4: 7 and 4.

## Key takeaways

- A min-heap is a complete tree where each node is <= its children; the root is the minimum.
- Stored in an array: children of `i` at `2i + 1` and `2i + 2`, parent at `(i - 1) / 2`.
- Push and pop are $O(\log n)$ (sift up/down), top is $O(1)$, building from $n$ values is $O(n)$.
- `heapq` is a min-heap on a plain list; negate values for a max-heap.
- k largest: min-heap of size k, $O(n \log k)$.
