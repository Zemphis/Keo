---
id: merge-sort
version: 1
---

# Merge sort

Merge sort is the cleanest example of **divide and conquer**: split the problem in half, solve each half recursively,
and combine the two answers. It sorts in $O(n \log n)$ in every case, it is stable, and its merge step is a template
for a whole family of counting problems.

## Divide and conquer

1. **Divide**: split the array into two halves.
2. **Conquer**: sort each half recursively (a single element is already sorted).
3. **Combine**: merge the two sorted halves into one sorted array.

All the real work happens in the merge.

## Merging two sorted halves

Two pointers walk the halves; at each step the smaller front element goes into the output.

```python
def merge(a: list[int], tmp: list[int], lo: int, mid: int, hi: int) -> None:
    # a[lo:mid] and a[mid:hi] are sorted
    i, j, k = lo, mid, lo
    while i < mid and j < hi:
        if a[i] <= a[j]:        # <= keeps equal elements in order: stable
            tmp[k] = a[i]
            i += 1
        else:
            tmp[k] = a[j]
            j += 1
        k += 1
    tmp[k:hi] = a[i:mid] + a[j:hi]  # whichever half has leftovers
    a[lo:hi] = tmp[lo:hi]


def merge_sort(a: list[int], tmp: list[int], lo: int, hi: int) -> None:
    if hi - lo <= 1:
        return
    mid = (lo + hi) // 2
    merge_sort(a, tmp, lo, mid)
    merge_sort(a, tmp, mid, hi)
    merge(a, tmp, lo, mid, hi)
```

Merging takes $O(\text{length})$ time because each step places one element. Allocating `tmp` once and passing it down
avoids allocating inside every call.

## Why O(n log n)

Draw the recursion tree. The top level merges $n$ elements; the next level merges two halves of $n/2$, again $n$ in
total; and so on. Each level does $O(n)$ work, and halving reaches size 1 after $\log_2 n$ levels. Total:
$O(n \log n)$, on every input, because the splits don't depend on the values.

Space is $O(n)$ for `tmp` plus $O(\log n)$ for the recursion. Merge sort is **stable** (thanks to `<=`) but **not in
place**.

## Doing extra work during the merge

When merging, every element of the left half came earlier in the original array than every element of the right half.
So the merge step sees each **cross pair** (one element from each half) in sorted context, and can count pairs with a
property in linear time instead of checking them one by one.

The classic example is counting **inversions**, pairs `i < j` with `a[i] > a[j]`. When `a[j]` from the right half is
placed before the remaining left elements, it is smaller than all of them: that's `mid - i` inversions at once.

```python
# inside merge, in the else branch:
inversions += mid - i   # a[i:mid] are all greater than a[j]
```

Pairs inside each half are counted by the recursive calls, cross pairs by the merge, so every pair is counted exactly
once and the total stays $O(n \log n)$. Some conditions are easier to count with a **separate** two-pointer pass over the
two sorted halves just before merging them; the halves are sorted, so that pass is also linear.

> [!tip] Counts get big
> An array of $n$ elements has up to $n(n-1)/2$ pairs: about $5 \times 10^9$ for $n = 10^5$. Python ints hold that
> exactly; in C++ or Java you would need a 64-bit type.

> [!question]- How many inversions does [3, 1, 2] have?
> Two: (3, 1) and (3, 2).

## Key takeaways

- Divide and conquer: split, recurse on halves, combine. Merge sort's combine step is the merge.
- Merging two sorted ranges with two pointers is linear; `<=` makes it stable.
- $\log n$ levels of $O(n)$ merging gives $O(n \log n)$ in every case; $O(n)$ extra space.
- During a merge, all left elements precede all right elements in the original order, so cross pairs can be counted
  in linear time per level.
