---
id: elementary-sorts
version: 1
---

# Selection and insertion sort

You will almost never hand-write a sort in real code: `sorted()` and `list.sort()` are far faster (they run in C) and
tested. But the simple sorts are the
best place to learn the vocabulary every sorting question uses (in place, stable, adaptive, comparisons versus
swaps), and insertion sort is still used inside real library sorts.

## Selection sort

Repeatedly find the smallest remaining element and swap it into the next position.

```python
def selection_sort(a: list[int]) -> None:
    n = len(a)
    for i in range(n):
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j                   # index of the smallest in a[i:]
        a[i], a[m] = a[m], a[i]
```

**Invariant**: after step `i`, `a[0..i]` holds the `i + 1` smallest values in sorted order.

It always does about $n^2/2$ comparisons, whatever the input: $\Theta(n^2)$ in every case. Its one strength is that it
makes at most $n - 1$ swaps, which matters only when writes are very expensive.

## Insertion sort

Grow a sorted prefix: take the next element and shift larger elements right until its place is found.

```python
def insertion_sort(a: list[int]) -> None:
    for i in range(1, len(a)):
        x, j = a[i], i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]             # shift right
            j -= 1
        a[j + 1] = x
```

**Invariant**: before step `i`, `a[0..i)` is sorted (it holds the original first `i` elements, rearranged).

Cost depends on the input:

- **Already sorted**: the inner loop never runs: $O(n)$.
- **Reversed**: every element shifts past all earlier ones: $O(n^2)$.
- In general the work is $O(n + \text{inversions})$, where an inversion is a pair that is out of order. Nearly sorted
  data has few inversions, so insertion sort is fast on it. A sort with this property is called **adaptive**.

Insertion sort also has tiny overhead, so for very small arrays (around 16 elements) it beats $O(n \log n)$ algorithms.
That is why real library sorts finish small pieces with insertion sort; Python's Timsort, for one, uses binary
insertion sort on short runs.

## Bubble sort, briefly

Bubble sort repeatedly swaps neighbouring elements that are out of order. It is $O(n^2)$, and slower in practice than
insertion sort. It is worth recognising, not using.

## Two properties to know for every sort

**Stable**: elements that compare equal keep their original relative order. This matters when sorting records by one
key after another (sort by name, then stably by score: equal scores stay in name order).

- Insertion sort is stable: it only moves an element past strictly larger ones (`a[j] > x`).
- Selection sort is **not** stable: the long-distance swap can jump an element over an equal one.

**In place**: uses $O(1)$ extra memory beyond the array. Both are in place.

| Sort      | Best                            | Worst    | Stable | In place |
| --------- | ------------------------------- | -------- | ------ | -------- |
| Selection | $O(n^2)$                        | $O(n^2)$ | no     | yes      |
| Insertion | $O(n)$                          | $O(n^2)$ | yes    | yes      |
| Bubble    | $O(n)$ with an early-exit check | $O(n^2)$ | yes    | yes      |

> [!question]- Why does insertion sort compare with `a[j] > x` and not `a[j] >= x`?
> With `>=`, an element would move past equal elements that came before it, breaking stability.

## Key takeaways

- Selection sort picks the minimum each round: always $\Theta(n^2)$ comparisons, at most $n - 1$ swaps, not stable.
- Insertion sort grows a sorted prefix: $O(n)$ on sorted input, $O(n^2)$ worst case, stable, adaptive.
- Insertion sort wins on tiny or nearly sorted arrays, which is why real sorts use it for small pieces.
- Know for every sort: best/worst time, stable or not, in place or not.
