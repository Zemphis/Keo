---
id: two-pointers-pattern
version: 1
---

# Recognising two pointers

Two pointers is less a single algorithm than a family of loops that walk an array with two indices instead of
comparing every pair. The skill this unit builds is recognition: seeing from the problem statement that two pointers
apply, and which variant.

## The cues

Reach for two pointers when you see one or more of:

- **Sorted input**, or input you're allowed to sort, plus a question about **pairs or triples** ("two numbers adding to",
  "closest sum", "count pairs below").
- **In-place rearranging** with $O(1)$ extra space: removing, compacting, partitioning, deduplicating.
- **Symmetry**: palindromes, comparing a sequence with its reverse.
- **Two sorted sequences** to merge or intersect.
- **A sequence where each value points to the next** (a linked list, a `next[]` array, a function applied repeatedly),
  with a question about cycles or the middle.

## The three variants

**Opposite ends** (sorted data, pairs): `l` at the start, `r` at the end, move one inward each step.

```python
l, r = 0, n - 1
while l < r:
    s = a[l] + a[r]
    if s == target:
        break               # found
    if s < target:
        l += 1
    else:
        r -= 1
```

Why it's safe: if `a[l] + a[r]` is too small, `a[l]` is too small with **every** remaining partner (they are all
`<= a[r]`), so `a[l]` can be discarded. Each step discards one element: $O(n)$.

**Same direction, read and write**: `read` scans everything, `write` marks where the next kept element goes; the prefix
before `write` is the finished result. In-place filtering in $O(n)$ time and $O(1)$ space.

**Fast and slow**: one pointer moves one step at a time, the other two. On a sequence that eventually cycles, they must
meet inside the cycle; when the fast one runs off the end, the slow one is at the middle.

## Counting with two pointers

When the condition is an inequality, one comparison can count many pairs at once. On sorted data, if
`a[l] + a[r] <= x`, then `a[l]` paired with **every** index from `l + 1` to `r` also satisfies it, so add `r - l` and move
`l`. This turns an $O(n^2)$ pair count into $O(n)$, and an $O(n^3)$ triple count into $O(n^2)$ (fix one element, count
pairs among the rest).

## When it doesn't fit

- Unsorted data where positions matter and sorting would lose them: a hash map is usually better for "find a pair".
- Subarray sums with negative numbers: pointers can't decide which way to move; use prefix sums.
- Questions about arbitrary subsets rather than pairs or contiguous runs.

> [!tip] Sorting first
> Sorting costs $O(n \log n)$ but often unlocks an $O(n)$ two-pointer pass, for $O(n \log n)$ overall. Say it explicitly:
> "Sorting is fine because the answer only depends on values, not positions."

## Key takeaways

- Cues: sorted data with pairs/triples, in-place rearranging, palindromes, merging, and cycles in next-pointer sequences.
- Opposite ends discards one element per step; read/write compacts in place; fast/slow finds cycles and middles.
- On sorted data, an inequality lets you count `r - l` pairs in one step.
- Fix one element and run two pointers on the rest to handle triples in $O(n^2)$.
- Prefer hash maps when positions matter or data can't be sorted; prefix sums for sums with negatives.
