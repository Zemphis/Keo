---
id: heap-pattern
version: 1
---

# Recognising heap problems

A heap answers one question fast, over and over, while the collection changes: "what is the smallest (or largest) item
right now?". Whenever a problem keeps asking that, a heap turns repeated $O(n)$ scans into $O(\log n)$ operations.

## The cues

- **Top k / k-th largest / k most frequent**, especially on a stream or when k is much smaller than n.
- **"Repeatedly take the smallest"**: merging, scheduling the next event, combining the two cheapest items.
- **Merging k sorted sources**: sorted lists, sorted files, sorted rows of a matrix.
- **Running median** or "the middle" of a changing collection.
- **Shortest path** with weights (Dijkstra) and greedy choices like "next task by earliest finish".

## The four shapes

**Size-k heap for top k.** Keep the k best items seen so far. To keep the k **largest**, use a **min**-heap: its top is the
weakest of the k, the one to evict when something better arrives. $O(n \log k)$ time, $O(k)$ space.

**k-way merge.** Put the first element of each sorted source in a min-heap as `(value, source, position)`. Pop the smallest,
output it, push the next element from the same source. Each pop and push is $O(\log k)$, so merging $N$ total elements costs
$O(N \log k)$.

**Two heaps for the median.** A max-heap holds the lower half, a min-heap the upper half, kept balanced (sizes equal or
differing by one). The median is at the top of one or both. Insertions are $O(\log n)$.

**Event simulation / greedy.** Keep pending items (events, available tasks, frontier nodes) keyed by time or cost; always
process the top.

## Python specifics

```python
import heapq

min_heap = []
heapq.heappush(min_heap, x)             # smallest at min_heap[0]
max_heap = []
heapq.heappush(max_heap, -x)            # negate: the largest is -max_heap[0]
merge = []
heapq.heappush(merge, (value, source, index))   # tuples compare by value first
heapq.heapify(values)                   # turn an existing list into a heap in O(n)
```

`heapq` works on a plain list, keeps only a **min**-heap, and has no "remove this element" or "decrease key". The standard workaround is **lazy deletion**: leave stale
entries in the heap, remember which are stale (a counter or a version number), and discard them when they reach the top.

## When not to use a heap

- You need the k-th element **once** from a list you already have: `heapq.nsmallest(k, a)` or sorting is simplest.
- You need arbitrary removals, ordered iteration or "nearest value to x": a sorted list kept with `bisect` (Python has no built-in balanced tree).
- Only the global min is ever needed with no updates: one scan.

> [!question]- You want the 10 cheapest flights out of a million results arriving one by one. Which heap, and what size?
> A max-heap of size 10: its top is the most expensive of the current 10, evicted when a cheaper flight arrives.

## Key takeaways

- Heap cues: top k, repeatedly take the smallest, merge k sorted sources, running median, event-driven greedy.
- k largest ⇒ min-heap of size k; k smallest ⇒ max-heap of size k.
- k-way merge pushes `(value, source, index)` and refills from the same source: $O(N \log k)$.
- Two heaps (max-heap of the lower half, min-heap of the upper half) track a median.
- No arbitrary deletion: use lazy deletion, or a `multiset` if you need order or removals.
