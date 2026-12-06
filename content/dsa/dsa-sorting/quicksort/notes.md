---
id: quicksort
version: 1
---

# Quicksort

Quicksort is the other famous divide-and-conquer sort. Where merge sort splits blindly and does the work when
combining, quicksort does the work when splitting: it **partitions** the array around a pivot so that nothing needs
combining afterwards. It sorts in place and is very fast in practice, with one weakness to understand: bad pivots.

## The idea

1. Pick a **pivot** value.
2. **Partition**: rearrange the range so that elements smaller than the pivot come first, then the pivot, then the
   rest. The pivot is now in its final sorted position.
3. Recursively sort the part left of the pivot and the part right of it.

## Lomuto partition

```cpp
int partition(std::vector<int>& a, int lo, int hi) {   // sorts around a[hi], range [lo, hi]
    int pivot = a[hi];
    int i = lo;                         // a[lo..i) holds elements < pivot
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) std::swap(a[i++], a[j]);
    std::swap(a[i], a[hi]);             // pivot goes right after the smaller elements
    return i;
}

void quickSort(std::vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int p = partition(a, lo, hi);
    quickSort(a, lo, p - 1);
    quickSort(a, p + 1, hi);
}
```

**Loop invariant**, in words: everything in `a[lo..i)` is smaller than the pivot, everything in `a[i..j)` is at least
the pivot, and `a[j..hi)` is not yet examined. Each step either grows the "smaller" region (swap and `i++`) or leaves
the element in the "at least" region. When `j` reaches `hi`, swapping the pivot into position `i` puts it exactly
between the two regions.

(Hoare's partition, with pointers moving in from both ends, does fewer swaps; Lomuto is easier to get right in an
interview.)

## Cost depends on the pivot

- **Good split** (pivot near the median): two halves, $T(n) = 2T(n/2) + O(n) = O(n \log n)$.
- **Bad split** (pivot is the smallest or largest): one side is empty, the other has $n - 1$ elements:
  $T(n) = T(n-1) + O(n) = O(n^2)$.

With "pivot = last element", an **already sorted** array is the worst case: every partition is maximally lopsided.
That is a realistic input, not a contrived one.

## Random pivots

Choosing the pivot uniformly at random (swap a random element to `a[hi]` first) makes the expected running time
$O(n \log n)$ for **every** input. Bad splits still happen, but a long run of them is astronomically unlikely, and even
splits as uneven as 1:9 still give $O(n \log n)$ depth. The randomness is in the algorithm, not in the data, so no
adversary can pick a slow input.

Many copies of the same value are a separate problem for Lomuto: all equal elements go to one side. Three-way
partitioning (less, equal, greater) fixes that.

## Properties

|             | Quicksort                                 | Merge sort                                           |
| ----------- | ----------------------------------------- | ---------------------------------------------------- |
| Time        | $O(n \log n)$ expected, $O(n^2)$ worst    | $O(n \log n)$ always                                 |
| Extra space | $O(\log n)$ expected stack                | $O(n)$ buffer                                        |
| Stable      | no                                        | yes                                                  |
| In practice | usually faster (in place, cache friendly) | predictable; good for linked lists and external data |

## What std::sort does

`std::sort` is an **introsort**: quicksort with a good pivot rule, which switches to **heapsort** if the recursion gets
too deep (so the worst case is $O(n \log n)$), and finishes small ranges with **insertion sort**. It is not stable; use
`std::stable_sort` (a merge sort) when equal elements must keep their order.

> [!question]- After Lomuto partitioning [3, 8, 2, 5, 4] around the last element 4, where does 4 end up?
> At index 2: the smaller elements 3 and 2 come first, then 4, then 5 and 8.

## Key takeaways

- Quicksort partitions around a pivot (which lands in its final place), then recurses on both sides.
- Lomuto invariant: `a[lo..i)` < pivot, `a[i..j)` ≥ pivot, rest unexamined.
- Balanced splits give $O(n \log n)$; consistently lopsided splits give $O(n^2)$, e.g. sorted input with a last-element
  pivot.
- Random pivots make $O(n \log n)$ the expected time for every input.
- In place, not stable; `std::sort` is introsort (quicksort + heapsort fallback + insertion sort).
