---
id: top-k
version: 1
---

# Top k elements

"The 10 highest scores", "the 5 most frequent words", "the 3 closest restaurants": top-k questions come up constantly.
Sorting everything costs $O(n \log n)$ and needs all the data at once. A **size-k heap** keeps only the best k seen so far,
costing $O(n \log k)$ time and $O(k)$ memory, and it works on a stream.

## The size-k heap

To keep the k **largest** items, use a **min**-heap holding at most k items. Its top is the weakest member of the current
top k:

```cpp
std::priority_queue<int, std::vector<int>, std::greater<int>> best;   // min-heap
for (int x : stream) {
    best.push(x);
    if ((int)best.size() > k) best.pop();     // evict the weakest; the k largest remain
}
```

When a new item arrives, it joins; if there are now k + 1 items, the smallest leaves. After the loop the heap holds the k
largest, and `best.top()` is the k-th largest.

Mirror it for the k **smallest**: a max-heap of size k.

## Tie-breaking

Interview problems often specify ties: "if two players have the same score, the one who registered first ranks higher".
Encode the whole ranking into what the heap compares, so "weakest" is well defined:

```cpp
// Rank by higher score, then lower index. The heap's top must be the WORST ranked of the kept items.
auto worse = [&](int a, int b) {            // true if a ranks better than b, so b is "worse"
    if (score[a] != score[b]) return score[a] > score[b];
    return a < b;
};
std::priority_queue<int, std::vector<int>, decltype(worse)> best(worse);
```

`priority_queue` puts on top the element that compares **largest** under its comparator. With `worse(a, b)` meaning "a
ranks better than b", the top is the item ranked worst, which is the one to evict. Getting this direction right is the
fiddliest part; test it on two items before relying on it.

## Getting the result in order

The heap holds the top k in heap order, not sorted. Pop everything into a vector (worst first) and reverse it, or copy and
`std::sort` the k items with the ranking comparator: $O(k \log k)$ extra.

## Alternatives

| Method                              | Time                      | Notes                       |
| ----------------------------------- | ------------------------- | --------------------------- |
| sort everything                     | $O(n \log n)$             | simplest; needs all data    |
| size-k heap                         | $O(n \log k)$             | streams; small k            |
| `nth_element` then sort the first k | $O(n + k \log k)$ average | needs all data, modifies it |
| `partial_sort`                      | $O(n \log k)$             | sorted top k in one call    |

> [!question]- With k = 2 and scores arriving 5, 9, 1, 7, what does the min-heap hold at the end?
> 7 and 9. 5 is evicted when 7 arrives (the heap briefly holds 5, 7, 9).

## Key takeaways

- k largest: min-heap capped at size k; its top is the k-th largest. k smallest: max-heap.
- $O(n \log k)$ time, $O(k)$ space, works on streams.
- Encode tie-breaking rules into the comparator so the top is always the item to evict.
- Pop and reverse (or sort the k survivors) to get the result in rank order.
