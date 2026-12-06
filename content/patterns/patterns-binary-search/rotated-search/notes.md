---
id: rotated-search
version: 1
---

# Searching rotated data

A **rotated** sorted array is a sorted array cut at some point with the two pieces swapped: `[10, 20, 30, 40, 50]`
rotated becomes `[40, 50, 10, 20, 30]`. It isn't sorted any more, so plain binary search fails, but it is two sorted runs
back to back, and binary search can still exploit that in $O(\log n)$.

(Throughout, values are distinct; duplicates break the trick below in the worst case.)

## Finding the rotation point

The rotation point is the index of the **smallest** element: the start of the second run. Compare elements with the
**last** element:

- everything in the first run is **greater** than the last element;
- everything in the second run is **less than or equal to** it.

So `a[i] <= a.back()` is `false...false true...true`, and the first true index is the rotation point:

```cpp
int rotationPoint(const std::vector<int>& a) {     // index of the minimum; 0 if not rotated
    int lo = 0, hi = (int)a.size() - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] <= a.back()) hi = mid;          // mid is in the second run
        else lo = mid + 1;                         // mid is in the first run
    }
    return lo;
}
```

For `[40, 50, 10, 20, 30]` the comparisons with 30 give false, false, true, true, true, so the point is index 2.

## Two ways to search

**Split and search twice.** With the rotation point `p`, `a[p..n)` and `a[0..p)` are each sorted. Search the right one
(or both) with ordinary binary search or `lower_bound`. This is easy to get right and also answers counting questions
("how many values are below x?": count in each run and add).

**One pass with a sorted half.** At any `mid`, at least one of the halves `[lo, mid]` and `[mid, hi]` is sorted (compare
its endpoints). If the target lies within the sorted half's range, search there; otherwise search the other half.

```cpp
int search(const std::vector<int>& a, int x) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == x) return mid;
        if (a[lo] <= a[mid]) {                                  // left half is sorted
            if (a[lo] <= x && x < a[mid]) hi = mid - 1; else lo = mid + 1;
        } else {                                                // right half is sorted
            if (a[mid] < x && x <= a[hi]) lo = mid + 1; else hi = mid - 1;
        }
    }
    return -1;
}
```

The split approach is usually easier to explain and harder to get wrong under pressure.

## Cues

"Sorted, then rotated", "circular log of increasing timestamps", "a sorted list that wraps around midnight": any
increasing sequence that restarts once.

> [!warning] Not rotated at all
> If the array isn't rotated, every element is `<= a.back()`, the rotation point is 0, and the "first run" is empty.
> Make sure your code handles an empty run.

> [!question]- What is the rotation point of [5, 6, 7, 1, 2]?
> Index 3 (the value 1): the first element that is at most the last element, 2.

## Key takeaways

- A rotated sorted array is two sorted runs; the rotation point is the minimum's index.
- Find it with `a[mid] <= a.back()` as a first-true predicate.
- Then binary search one or both runs; counting questions add the two runs' counts.
- Alternatively, at each step one half is sorted: decide whether the target lies in it.
- Assume distinct values; duplicates can force linear time.
