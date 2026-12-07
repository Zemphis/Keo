---
id: sorting-in-cpp
version: 1
---

# Sorting in Python

Python's sort is one of the best in any language, and you will use it in a large share of interview solutions: as the
answer itself, or as the first step that makes the real algorithm possible. Knowing its guarantees and how to express
ordering rules with **key functions** saves time and bugs.

## The library calls

| Call                                     | What it does                                         | Cost          |
| ---------------------------------------- | ---------------------------------------------------- | ------------- |
| `sorted(items)`                          | returns a **new** sorted list; works on any iterable | $O(n \log n)$ |
| `items.sort()`                           | sorts a list **in place** and returns `None`         | $O(n \log n)$ |
| `heapq.nsmallest(k, items)` / `nlargest` | the k smallest/largest, sorted                       | $O(n \log k)$ |
| `min(items)` / `max(items)`              | one extreme value                                    | $O(n)$        |

Both sorts use **Timsort**: a merge sort that detects runs that are already in order. It is $O(n \log n)$ in the worst
case, close to $O(n)$ on nearly sorted data, and **stable**: items that compare equal keep their original order.

A classic slip: `nums = nums.sort()` sets `nums` to `None`.

## Key functions

Instead of a comparator, you pass `key=`: a function called **once per item**, whose results are compared instead of
the items.

```python
words = ["pear", "Fig", "banana"]
sorted(words, key=len)                  # ['Fig', 'pear', 'banana']
sorted(words, key=str.lower)            # case-insensitive
sorted(nums, reverse=True)              # largest first
people.sort(key=lambda p: p.age)        # by an attribute
```

`reverse=True` reverses the whole order but stays stable for equal keys.

## Sorting by several keys

Tuples compare item by item, so a key that returns a tuple sorts by several fields at once: the second field only
breaks ties in the first, and so on.

```python
# by score descending, then name ascending
players.sort(key=lambda p: (-p.score, p.name))
```

To flip the direction of one **numeric** field, negate it. For a field you can't negate (a string), use stability:
sort by the secondary key first, then by the primary key.

```python
players.sort(key=lambda p: p.name)                   # secondary: name ascending
players.sort(key=lambda p: p.score, reverse=True)    # primary: score descending, ties keep name order
```

## Comparator logic

When the rule really compares two items ("put `a` before `b` if `a + b > b + a`"), wrap a comparator with
`functools.cmp_to_key`. It returns a negative number when `x` should come first, positive when `y` should, and 0 when
they are equal:

```python
from functools import cmp_to_key

def compare(x: str, y: str) -> int:
    return -1 if x + y > y + x else (1 if x + y < y + x else 0)

pieces.sort(key=cmp_to_key(compare))
```

The comparator must be **consistent**: it must say "equal" (0) for equal items and never claim both `x < y` and
`y < x`. A comparator that does is a bug in any language; in C++ it is undefined behaviour, in Python it just gives a
wrong order. Prefer a tuple key whenever one exists: it is clearer and faster.

## Sorting indices

When several lists run in parallel, or you need to remember original positions, sort the **indices**:

```python
order = sorted(range(len(scores)), key=lambda i: scores[i])   # or key=scores.__getitem__
for i in order:
    print(names[i], scores[i])
```

`sorted(zip(scores, names))` works too when you want the pairs themselves.

## Sorting as a first step

Many problems become easy once the data is sorted:

- **Two pointers**: pair sums, closest pairs, removing duplicates.
- **Binary search** (`bisect`): "how many values lie in $[lo, hi]$" is two searches.
- **Greedy**: intervals by end time, tasks by deadline.
- **Grouping**: equal items become neighbours.

The sort costs $O(n \log n)$, which usually dominates the linear pass that follows. If the problem needs the original
order, sort a copy or sort indices.

> [!question]- Why does `sorted(pairs)` on a list of (value, index) tuples never compare the indices "badly"?
> It does compare them, but only to break ties between equal values, and indices are distinct ints, so the order is
> well defined: equal values end up in index order.

## Key takeaways

- `sorted()` returns a new list; `list.sort()` sorts in place and returns `None`. Both are stable Timsort, $O(n \log n)$.
- Express the order with `key=`; use tuple keys for several fields and negate numbers to flip one direction.
- Use stability (two passes) to reverse a field you can't negate, and `cmp_to_key` only for genuinely pairwise rules.
- Sort indices to keep parallel lists in step.
- Sorting first often unlocks two pointers, binary search or a greedy pass.
