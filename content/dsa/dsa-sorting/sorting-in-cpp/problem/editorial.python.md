## Intuition

The ranking is a sort with a three-level key. Because the data sits in three parallel lists, sort the indices with a key that reads all three.

## Algorithm

1. Fill `idx` with `0 .. n-1`.
2. Sort the indices with the key `(-scores[i], ages[i], names[i])`: scores descending (negated), then ages ascending, then names ascending,
   falling through to the next key only on a tie.
3. Output `names[idx[0]], names[idx[1]], ...`.

## Why it's correct

Tuples compare item by item, so player `i` sorts before player `j` exactly when the rules rank `i` first, and equal keys mean they
are completely equal, so it is a valid strict ordering. Players equal on every key have identical names, so their
relative order doesn't affect the output.

## Complexity

- Time: $O(n \log n)$ comparisons, each $O(L)$ for names of length up to $L = 10$.
- Space: $O(n)$ for the indices and the result.

## Common mistakes

Writing `scores[i] >= scores[j]`, which breaks the strict-ordering rule and can crash on many ties. Getting a direction
backwards: ages ascend while scores descend.

```python
def rank_players(names: list[str], scores: list[int], ages: list[int]) -> list[str]:
    # Higher score first (negated), then younger first, then alphabetical.
    order = sorted(range(len(names)), key=lambda i: (-scores[i], ages[i], names[i]))
    return [names[i] for i in order]
```
