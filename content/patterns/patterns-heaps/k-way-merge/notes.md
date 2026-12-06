---
id: k-way-merge
version: 1
---

# Merging k sorted lists

Merging two sorted lists takes two pointers. With **k** sorted sources (log files from k servers, sorted rows of a
matrix, results from k search shards) you need, at every step, the smallest of k current heads, which is exactly what a
min-heap provides.

## The algorithm

1. Push the first element of every non-empty source into a min-heap, together with where it came from:
   `(value, source, index)`.
2. Pop the smallest. It is the next element of the merged output.
3. If its source has another element, push that one.
4. Repeat until the heap is empty (or until you've produced as many elements as you need).

```cpp
using T = std::tuple<int, int, int>;                          // value, source, index within source
std::priority_queue<T, std::vector<T>, std::greater<T>> pq;
for (int s = 0; s < (int)src.size(); s++)
    if (!src[s].empty()) pq.push({src[s][0], s, 0});
std::vector<int> merged;
while (!pq.empty()) {
    auto [v, s, i] = pq.top(); pq.pop();
    merged.push_back(v);
    if (i + 1 < (int)src[s].size()) pq.push({src[s][i + 1], s, i + 1});
}
```

**Why it's correct**: the heap always contains the smallest not-yet-output element of each source. The overall smallest
remaining element is one of those heads, so popping the heap's minimum outputs elements in sorted order.

## Cost

The heap never holds more than k entries, so each push and pop is $O(\log k)$. With $N$ elements in total, a full merge
costs $O(N \log k)$ time and $O(k)$ extra space (plus the output).

Compare: concatenating and sorting is $O(N \log N)$; merging lists pairwise one after another is $O(N k)$ in the worst case;
merging them in a balanced tournament (pairs, then pairs of pairs) is also $O(N \log k)$.

## Stopping early: the k-th smallest

To find the **k-th smallest** element across all sources (k here is a count, not the number of sources), run the merge and
stop after k pops. That costs $O(k \log m)$ for $m$ sources plus building the heap, often far less than merging everything.

## Details

- **Empty sources**: skip them when initialising, or you'll read `src[s][0]` out of bounds.
- **Ties**: tuples compare by value first, then source and index, so equal values come out in a deterministic order.
- The same pattern works for linked lists (push node pointers) and for "smallest range covering one element from each list"
  (also track the current maximum).

> [!question]- Rows [1, 4, 9], [2, 3] and [5]: what is the 4th smallest element? 4. The merge produces 1, 2, 3, 4, …, and the 4th pop is 4.

## Key takeaways

- Keep each source's current head in a min-heap of `(value, source, index)`; pop the minimum, push its successor.
- $O(N \log k)$ time and $O(k)$ heap space for k sources and N elements.
- Stop after k pops to get the k-th smallest without a full merge.
- Skip empty sources; tuples give deterministic tie order.
