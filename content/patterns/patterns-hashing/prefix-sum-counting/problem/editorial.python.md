## Intuition

Counting colours in every piece is $O(n^2)$. Instead use prefix counts: the piece covering positions `i+1..j` contains
`a_j - a_i` beads of colour a, and similarly for b and c. It is balanced when these three numbers are equal, that is when

$$a_j - b_j = a_i - b_i \quad\text{and}\quad b_j - c_j = b_i - c_i.$$

So each prefix has a **state**, the pair of differences, and balanced pieces are exactly pairs of prefixes with the same
state.

## Algorithm

1. Walk the string, updating the three counts.
2. Compute the state `(a - b, b - c)` and use the tuple as a dict key.
3. If the state was seen before at prefix index `i`, the piece `(i, j]` is balanced; update the best length with `j - i`.
   Otherwise record `j` as the state's first index.
4. Seed state `(0, 0)` at index 0 so pieces starting at the first bead count.

## Why it's correct

Equal states at `i < j` imply equal colour counts in the piece between them, by the equations above, and conversely. For
each end `j`, the longest balanced piece starts at the earliest prefix with the same state, which is exactly what the map
stores. Pieces are non-empty because `i < j`.

## Complexity

- Time: $O(n)$ on average.
- Space: $O(n)$ for the map.

## Common mistakes

Using a single difference (say `a - b`), which ignores c entirely. Overwriting the stored index on every occurrence, which
finds the **shortest** pieces instead of the longest. Packing the pair without an offset, so negative differences collide
with positive ones.

```python
def longest_even_run(beads: str) -> int:
    # State after a prefix: (count_a - count_b, count_b - count_c). A piece is balanced
    # exactly when the states at its two ends are equal.
    first = {(0, 0): 0}  # state -> first prefix index with it (the empty prefix)
    a = b = c = best = 0
    for j, ch in enumerate(beads, 1):
        if ch == "a":
            a += 1
        elif ch == "b":
            b += 1
        else:
            c += 1
        key = (a - b, b - c)
        if key in first:
            best = max(best, j - first[key])  # earliest start gives the longest piece
        else:
            first[key] = j
    return best
```
