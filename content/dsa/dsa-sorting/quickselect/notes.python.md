---
id: quickselect
version: 1
---

# Quickselect

"Find the k-th smallest element" sounds like a sorting problem, and sorting does solve it in $O(n \log n)$. But you
only need one element in its correct position, not all of them. **Quickselect** reuses quicksort's partition and
recurses into just one side, which brings the expected cost down to $O(n)$.

## From quicksort to quickselect

After partitioning, the pivot sits at its final sorted index `p`. Compare `p` with the index you want, `k` (0-based):

- `p == k`: the pivot is the answer.
- `k < p`: the answer is in the left part; ignore the right part completely.
- `k > p`: the answer is in the right part.

```python
import random


def quickselect(a: list[int], k: int) -> int:          # k is 0-based
    lo, hi = 0, len(a) - 1
    while True:
        if lo == hi:
            return a[lo]
        r = random.randint(lo, hi)                     # random pivot
        a[r], a[hi] = a[hi], a[r]
        p = partition(a, lo, hi)                       # Lomuto, as in quicksort
        if p == k:
            return a[p]
        if k < p:
            hi = p - 1
        else:
            lo = p + 1
```

Recursion isn't needed: only one side is kept, so a loop that narrows `[lo, hi]` does the job with $O(1)$ extra space.
Note that quickselect **rearranges** the array.

## Why expected O(n)

With a random pivot, the kept side is on average a constant fraction of the range. Even pessimistically, if each step
keeps about $3/4$ of the elements, the work is

$$n + \tfrac{3}{4}n + \left(\tfrac{3}{4}\right)^2 n + \dots \le 4n = O(n).$$

Compare quicksort, which keeps **both** sides: $n$ work per level for $\log n$ levels. Dropping a side is what removes
the $\log n$ factor.

The worst case is still $O(n^2)$ (every pivot lands at an end). Random pivots make it vanishingly unlikely. There is a
deterministic $O(n)$ algorithm (median of medians), but it is slower in practice and rarely expected in interviews.

## The alternatives

| Approach          | Time            | Notes                                   |
| ----------------- | --------------- | --------------------------------------- |
| Sort, then index  | $O(n \log n)$   | simplest; keeps everything sorted       |
| Size-k heap       | $O(n \log k)$   | good when k is small or data streams in |
| Quickselect       | $O(n)$ expected | modifies the array                      |
| `heapq.nsmallest` | $O(n \log k)$   | the standard-library size-k heap        |

```python
import heapq

kth = sorted(a)[k]                    # O(n log n), simplest
kth = heapq.nsmallest(k + 1, a)[-1]   # O(n log k), good for small k
```

Python has no built-in quickselect (C++ has `std::nth_element`). In an interview, `sorted(a)[k]` or `heapq` is a fine
first answer; be ready to implement quickselect when asked for $O(n)$. In practice the C-implemented `sorted` often
beats a hand-written Python quickselect unless $n$ is very large.

## Selecting by a derived key

Often you select by something computed from each element: distance to a point, absolute difference, a score. Compute
the keys into a new list first (or pass `key=` to `sorted`/`heapq.nsmallest`), then select on that list. Python ints
don't overflow, so differences of large values are safe.

> [!tip] 1-based or 0-based?
> Problems often say "the k-th smallest" meaning 1-based. The index you select is then `k - 1`.

> [!question]- Why can't you use quickselect to find the k smallest elements in sorted order for free?
> It only guarantees that the first k positions hold the k smallest values, in no particular order. Sorting those k
> costs an extra $O(k \log k)$.

## Key takeaways

- Quickselect partitions and keeps only the side containing index k.
- Expected $O(n)$ with a random pivot (a geometric sum); $O(n^2)$ worst case.
- It runs as a loop in $O(1)$ extra space but reorders the array.
- Python has no `nth_element`: use `sorted` or `heapq.nsmallest` ($O(n \log k)$, suits streams), or write quickselect.
- Compute derived keys first, and convert 1-based k to index `k - 1`.
