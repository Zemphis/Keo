---
id: masks-as-sets
version: 1
---

# Masks as sets

Whenever the items in a set come from a small, fixed universe (26 letters, 10 digits, at most 32 or 64 features), the whole
set fits in one integer: bit `i` is 1 when item `i` is present. Set operations then cost a single integer operation, and
comparisons that would loop over characters become one `&`.

## Building a mask

```python
def letter_mask(w: str) -> int:
    m = 0
    for c in w:
        m |= 1 << (ord(c) - ord('a'))
    return m
```

Repeated letters set the same bit again, so the mask is the **set** of letters, ignoring order and counts.

## Set operations

| Question                          | Expression                          |
| --------------------------------- | ----------------------------------- |
| Do the sets intersect?            | `(a & b) != 0`                      |
| Is `a` a subset of `b`?           | `(a & ~b) == 0`, or `(a \| b) == b` |
| Union / intersection / difference | `a \| b`, `a & b`, `a & ~b`         |
| Size of the set                   | `a.bit_count()`                     |
| Same set of letters?              | `a == b`                            |

## Pairwise comparisons

"Count pairs of words with no letter in common" compares every pair. With strings that's $O(n^2 \cdot L)$ (or worse); with
masks it's $O(n \cdot L)$ to build them plus $O(n^2)$ one-operation comparisons. For $n$ in the thousands that's a few
million `&` operations, about a second of Python.

## Grouping by mask

When many words share the same mask, compare **masks** rather than words: count how many words have each mask in a hash map,
then compare each pair of distinct masks, multiplying their counts. With at most $2^{26}$ possible masks but usually far
fewer distinct ones, this can cut the work dramatically.

## Masks as keys

A mask is a perfectly good hash-map key: "group words that use the same set of letters" is a map from mask to list. It's also
a compact visited-state for searches ("which keys have I collected?").

> [!question]- Words "deed" and "eddy". Do their letter masks differ?
> Yes: "deed" is {d, e}, "eddy" is {d, e, y}. But "deed" and "dee" have the same mask.

## Key takeaways

- A set over a small universe is an integer; bit i means item i is present.
- Intersect with &, unite with |, test subsets with a & ~b, count with popcount.
- Pairwise set comparisons drop from O(L) to O(1) each.
- Masks make good hash keys; group equal masks to avoid repeated comparisons.
