---
id: combinations-with-duplicates
version: 1
---

# Combinations with duplicates

"Find every combination of items that adds up to a target, each item used at most once" is a combinations search. When
the input contains **repeated values**, a naive search lists the same combination several times: {1, 2} built from the first
2 and {1, 2} built from the second 2 look identical. The fix is a sort and a one-line skip rule.

## The plain search

Choose items in increasing index order, starting after the last chosen one, and track the remaining target:

```python
def go(a: list[int], start: int, remaining: int, cur: list[int], out: list[list[int]]) -> None:
    if remaining == 0:
        out.append(cur[:])                  # copy: cur keeps changing
        return
    for i in range(start, len(a)):
        if a[i] > remaining:
            break                           # sorted, positive values: nothing later fits either
        cur.append(a[i])
        go(a, i + 1, remaining - a[i], cur, out)
        cur.pop()
```

The `break` is a pruning that relies on the array being **sorted** and values being **positive**: once one value is too
big, all later ones are too.

## Skipping duplicates at the same depth

Sort the values. At a given depth (one level of the recursion, one call's loop), choosing the first copy of a value already
explores **every** combination that starts with that value at this position. Choosing a later copy of the same value would
explore the same combinations again. So skip a value equal to the previous one **in the same loop**:

```python
for i in range(start, len(a)):
    if i > start and a[i] == a[i - 1]:
        continue                            # same value already tried at this depth
    ...
```

Note `i > start`, not `i > 0`: the **first** element considered at this depth is always allowed, even if it equals the
element just before `start`. That's what lets a combination contain the value twice ({2, 2}), using two different copies at
two different depths.

## Output order

Sorting first and choosing in increasing index order produces each combination in non-decreasing order, and the
combinations themselves in lexicographic order, with no final sort needed.

## Cost

In the worst case the number of combinations is exponential, and so is the search; pruning by the remaining target and
skipping duplicates keep it practical for inputs of around 20 to 30 values.

> [!question]- Values [1, 2, 2, 3], target 5. Which combinations does the search list?
> [1, 2, 2] and [2, 3]. The second 2 is skipped at the depth where the first 2 was already tried, so [2, 3] appears once.

## Key takeaways

- Each item used at most once: loop from a start index and recurse with `i + 1`.
- Sort, then skip `a[i] == a[i - 1]` when `i > start` to avoid duplicate combinations.
- `i > start` (not `i > 0`) still allows repeated values from different copies at different depths.
- With sorted positive values, break once a value exceeds the remaining target.
- Sorted input plus increasing choices gives lexicographic output for free.
